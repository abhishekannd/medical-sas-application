<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Medicine;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function show(Request $request)
    {
        $cart = $this->getOrCreateCart($request->user()->id);
        return response()->json($this->formatCart($cart));
    }

    public function addItem(Request $request)
    {
        $data = $request->validate([
            'medicine_id' => 'required|exists:medicines,id',
            'quantity' => 'required|integer|min:1|max:10000',
        ]);

        $med = Medicine::where('is_active', true)->findOrFail($data['medicine_id']);

        if ($med->stock_qty < 1) {
            return response()->json(['message' => 'This medicine is currently out of stock.'], 422);
        }

        $cart = $this->getOrCreateCart($request->user()->id);
        $existing = CartItem::where('cart_id', $cart->id)
            ->where('medicine_id', $med->id)
            ->first();

        $newQty = ($existing ? $existing->quantity : 0) + (int) $data['quantity'];
        if ($newQty < $med->min_order_qty) {
            $newQty = $med->min_order_qty;
        }

        if ($newQty > $med->stock_qty) {
            return response()->json([
                'message' => "Only {$med->stock_qty} units available in stock for {$med->name}.",
            ], 422);
        }

        if ($existing) {
            $existing->update(['quantity' => $newQty]);
        } else {
            CartItem::create([
                'cart_id' => $cart->id,
                'medicine_id' => $med->id,
                'quantity' => $newQty,
            ]);
        }

        return response()->json([
            'message' => "{$med->name} added to your unified cart.",
            'cart' => $this->formatCart($cart->fresh()),
        ]);
    }

    public function updateItem(Request $request, int $itemId)
    {
        $data = $request->validate([
            'quantity' => 'required|integer|min:1|max:10000',
        ]);

        $cart = $this->getOrCreateCart($request->user()->id);
        $item = CartItem::where('cart_id', $cart->id)->with('medicine')->findOrFail($itemId);

        if ($data['quantity'] < $item->medicine->min_order_qty) {
            return response()->json([
                'message' => "Minimum order quantity is {$item->medicine->min_order_qty}.",
            ], 422);
        }

        if ($data['quantity'] > $item->medicine->stock_qty) {
            return response()->json([
                'message' => "Only {$item->medicine->stock_qty} units available in stock.",
            ], 422);
        }

        $item->update(['quantity' => $data['quantity']]);

        return response()->json([
            'message' => 'Cart updated.',
            'cart' => $this->formatCart($cart->fresh()),
        ]);
    }

    public function removeItem(Request $request, int $itemId)
    {
        $cart = $this->getOrCreateCart($request->user()->id);
        $item = CartItem::where('cart_id', $cart->id)->findOrFail($itemId);
        $item->delete();

        return response()->json([
            'message' => 'Item removed from cart.',
            'cart' => $this->formatCart($cart->fresh()),
        ]);
    }

    public function clear(Request $request)
    {
        $cart = $this->getOrCreateCart($request->user()->id);
        $cart->items()->delete();

        return response()->json([
            'message' => 'Cart cleared.',
            'cart' => $this->formatCart($cart->fresh()),
        ]);
    }

    protected function getOrCreateCart(int $buyerId): Cart
    {
        return Cart::firstOrCreate(['buyer_id' => $buyerId]);
    }

    protected function formatCart(Cart $cart): array
    {
        $cart->load(['items.medicine.company:id,name', 'items.medicine.category:id,name']);

        $items = [];
        $subtotal = 0;
        $taxTotal = 0;
        $totalQty = 0;
        $companyNames = [];
        $vendorBuckets = [];

        foreach ($cart->items as $cartItem) {
            $med = $cartItem->medicine;
            if (!$med) {
                continue;
            }
            $taxable = round($med->ptr * $cartItem->quantity, 2);
            $tax = round($taxable * ($med->gst_rate / 100), 2);
            $lineTotal = round($taxable + $tax, 2);

            $subtotal += $taxable;
            $taxTotal += $tax;
            $totalQty += $cartItem->quantity;
            $companyNames[$med->company?->name ?? 'General'] = true;
            $vendorBuckets[$med->seller_id] = true;

            // Keep seller_id hidden from buyer cart response — unified SS Pharma experience
            $items[] = [
                'id' => $cartItem->id,
                'medicine_id' => $med->id,
                'name' => $med->name,
                'composition' => $med->composition,
                'company_name' => $med->company?->name ?? 'General',
                'category_name' => $med->category?->name ?? 'General',
                'pack_size' => $med->pack_size,
                'hsn_code' => $med->hsn_code,
                'batch_number' => $med->batch_number,
                'expiry_date' => $med->expiry_date?->format('Y-m-d'),
                'mrp' => $med->mrp,
                'ptr' => $med->ptr,
                'gst_rate' => $med->gst_rate,
                'stock_qty' => $med->stock_qty,
                'min_order_qty' => $med->min_order_qty,
                'quantity' => $cartItem->quantity,
                'taxable_amount' => $taxable,
                'tax_amount' => $tax,
                'line_total' => $lineTotal,
            ];
        }

        return [
            'id' => $cart->id,
            'items' => $items,
            'summary' => [
                'item_count' => count($items),
                'total_qty' => $totalQty,
                'company_count' => count($companyNames),
                'routing_groups' => count($vendorBuckets), // Shows automated split count generically
                'subtotal' => round($subtotal, 2),
                'tax_amount' => round($taxTotal, 2),
                'grand_total' => round($subtotal + $taxTotal, 2),
            ],
        ];
    }
}
