<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\Medicine;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\SubOrder;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderRoutingService
{
    public function __construct(protected NotificationService $notifications)
    {
    }

    /**
     * Automated Routing Engine:
     * Takes a buyer's unified cart containing medicines from multiple distributors,
     * validates stock atomically, creates a single master Order for the buyer,
     * automatically splits items distributor-wise into isolated SubOrders,
     * decrements inventory, logs low-stock alerts, and notifies all parties.
     */
    public function checkout(
        User $buyer,
        ?string $shippingAddress = null,
        ?string $notes = null,
        string $paymentMethod = 'COD'
    ): Order
    {
        return DB::transaction(function () use ($buyer, $shippingAddress, $notes, $paymentMethod) {
            $cart = Cart::where('buyer_id', $buyer->id)
                ->with(['items.medicine.company', 'items.medicine.category', 'items.medicine.seller'])
                ->lockForUpdate()
                ->first();

            if (!$cart || $cart->items->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => ['Your cart is empty. Add medicines before placing an order.'],
                ]);
            }

            // Lock medicines & validate availability
            $medicineIds = $cart->items->pluck('medicine_id')->all();
            $lockedMedicines = Medicine::whereIn('id', $medicineIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($cart->items as $item) {
                $med = $lockedMedicines->get($item->medicine_id);
                if (!$med || !$med->is_active) {
                    throw ValidationException::withMessages([
                        'cart' => ["Medicine '{$item->medicine?->name}' is no longer available."],
                    ]);
                }
                if ($item->quantity < $med->min_order_qty) {
                    throw ValidationException::withMessages([
                        'cart' => ["Minimum order quantity for {$med->name} is {$med->min_order_qty}."],
                    ]);
                }
                if ($med->stock_qty < $item->quantity) {
                    throw ValidationException::withMessages([
                        'cart' => ["Insufficient stock for {$med->name}. Available: {$med->stock_qty}."],
                    ]);
                }
            }

            // Generate sequential master order number
            $year = now()->format('Y');
            $nextSeq = (Order::max('id') ?? 0) + 1;
            $orderNumber = sprintf('SSP-%s-%04d', $year, $nextSeq);

            $masterAddress = $shippingAddress ?: trim(implode(', ', array_filter([
                $buyer->address,
                $buyer->city,
                $buyer->state,
                $buyer->pincode,
            ])));

            $order = Order::create([
                'order_number' => $orderNumber,
                'buyer_id' => $buyer->id,
                'status' => 'routed',
                'subtotal' => 0,
                'tax_amount' => 0,
                'grand_total' => 0,
                'shipping_address' => $masterAddress,
                'notes' => $notes,
                'payment_method' => $paymentMethod,
            ]);

            // Group cart items by seller/distributor (Automated Routing Rule)
            $groupedBySeller = $cart->items->groupBy(function ($item) use ($lockedMedicines) {
                return $lockedMedicines->get($item->medicine_id)->seller_id;
            });

            $orderSubtotal = 0;
            $orderTax = 0;
            $subIndex = 1;
            $routedSellerCount = $groupedBySeller->count();

            foreach ($groupedBySeller as $sellerId => $sellerItems) {
                $subSubtotal = 0;
                $subTax = 0;

                $subOrder = SubOrder::create([
                    'sub_order_number' => sprintf('%s-S%d', $orderNumber, $subIndex++),
                    'order_id' => $order->id,
                    'seller_id' => $sellerId,
                    'status' => 'pending',
                    'subtotal' => 0,
                    'tax_amount' => 0,
                    'total_amount' => 0,
                ]);

                foreach ($sellerItems as $cartItem) {
                    $med = $lockedMedicines->get($cartItem->medicine_id);
                    $qty = (int) $cartItem->quantity;
                    $unitPrice = (float) $med->ptr;
                    $gstRate = (float) $med->gst_rate;

                    $taxable = round($unitPrice * $qty, 2);
                    $tax = round($taxable * ($gstRate / 100), 2);
                    $lineTotal = round($taxable + $tax, 2);

                    OrderItem::create([
                        'order_id' => $order->id,
                        'sub_order_id' => $subOrder->id,
                        'medicine_id' => $med->id,
                        'seller_id' => $sellerId,
                        'medicine_name' => $med->name,
                        'company_name' => $cartItem->medicine->company?->name ?? 'Unknown',
                        'category_name' => $cartItem->medicine->category?->name ?? 'General',
                        'composition' => $med->composition,
                        'hsn_code' => $med->hsn_code ?: '3004',
                        'pack_size' => $med->pack_size,
                        'batch_number' => $med->batch_number,
                        'expiry_date' => $med->expiry_date,
                        'mrp' => $med->mrp,
                        'unit_price' => $unitPrice,
                        'gst_rate' => $gstRate,
                        'quantity' => $qty,
                        'fulfilled_qty' => $qty,
                        'taxable_amount' => $taxable,
                        'tax_amount' => $tax,
                        'line_total' => $lineTotal,
                    ]);

                    // Deduct stock immediately upon order confirmation
                    $med->decrement('stock_qty', $qty);
                    $med->refresh();

                    if ($med->stock_qty <= $med->low_stock_threshold) {
                        $seller = $cartItem->medicine->seller;
                        $this->notifications->notify(
                            $seller,
                            'low_stock_alert',
                            "Low Stock Alert: {$med->name}",
                            "Remaining stock for {$med->name} (Batch {$med->batch_number}) is {$med->stock_qty} units (threshold: {$med->low_stock_threshold}).",
                            ['in_app', 'sms'],
                            ['medicine_id' => $med->id, 'stock_qty' => $med->stock_qty]
                        );
                    }

                    $subSubtotal += $taxable;
                    $subTax += $tax;
                }

                $subTotal = round($subSubtotal + $subTax, 2);
                $subOrder->update([
                    'subtotal' => round($subSubtotal, 2),
                    'tax_amount' => round($subTax, 2),
                    'total_amount' => $subTotal,
                ]);

                $orderSubtotal += $subSubtotal;
                $orderTax += $subTax;

                // Notify respective Distributor ONLY about their own routed Sub-Order
                $sellerUser = User::find($sellerId);
                if ($sellerUser) {
                    $this->notifications->notify(
                        $sellerUser,
                        'sub_order_routed',
                        "New Routed Order {$subOrder->sub_order_number}",
                        "You received a new routed sub-order ({$subOrder->sub_order_number}) worth Rs. " . number_format($subTotal, 2) . " containing " . $sellerItems->count() . " item(s) for fulfillment.",
                        ['in_app', 'whatsapp', 'sms', 'email'],
                        ['sub_order_id' => $subOrder->id, 'order_id' => $order->id]
                    );
                }
            }

            $orderGrand = round($orderSubtotal + $orderTax, 2);
            $order->update([
                'subtotal' => round($orderSubtotal, 2),
                'tax_amount' => round($orderTax, 2),
                'grand_total' => $orderGrand,
            ]);

            // Clear buyer's unified cart
            $cart->items()->delete();

            // Notify Buyer (single unified confirmation under SS Pharma)
            $this->notifications->notify(
                $buyer,
                'order_placed',
                "Order Confirmed: {$order->order_number}",
                "Your unified order {$order->order_number} totaling Rs. " . number_format($orderGrand, 2) . " has been placed and is being processed by SS Pharma.",
                ['in_app', 'whatsapp', 'sms', 'email'],
                ['order_id' => $order->id]
            );

            // Notify SS Pharma Admin
            $this->notifications->notifyAdmins(
                'order_routed',
                "New Master Order {$order->order_number} Routed",
                "Buyer {$buyer->business_name} placed order {$order->order_number} (Rs. " . number_format($orderGrand, 2) . "), auto-routed into {$routedSellerCount} distributor sub-order(s).",
                ['in_app', 'email'],
                ['order_id' => $order->id, 'sub_orders_count' => $routedSellerCount]
            );

            return $order->load(['items', 'subOrders.seller', 'buyer']);
        });
    }

    /**
     * Recompute master order status automatically when distributor sub-orders progress.
     */
    public function syncMasterOrderStatus(Order $order): Order
    {
        if (in_array($order->status, ['invoiced', 'dispatched', 'delivered', 'cancelled'], true)) {
            return $order;
        }

        $statuses = $order->subOrders()->pluck('status');
        if ($statuses->isEmpty()) {
            return $order;
        }

        $total = $statuses->count();
        $receivedCount = $statuses->filter(fn ($s) => $s === 'received_at_hub')->count();
        $activeCount = $statuses->filter(fn ($s) => in_array($s, ['accepted', 'packing', 'dispatched_to_hub', 'received_at_hub', 'shortage_reported'], true))->count();

        if ($receivedCount === $total) {
            $newStatus = 'collected';
        } elseif ($receivedCount > 0) {
            $newStatus = 'partially_collected';
        } elseif ($activeCount > 0) {
            $newStatus = 'processing';
        } else {
            $newStatus = 'routed';
        }

        if ($order->status !== $newStatus) {
            $order->update(['status' => $newStatus]);
        }

        return $order->fresh();
    }
}
