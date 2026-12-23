<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SubOrder;
use App\Services\NotificationService;
use App\Services\OrderRoutingService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SellerOrderController extends Controller
{
    public function __construct(
        protected OrderRoutingService $routing,
        protected NotificationService $notifications
    ) {
    }

    /**
     * Strictly scoped to sub-orders routed exclusively to this distributor.
     * Buyer personal details remain shielded — distributor fulfills to SS Pharma Hub!
     */
    public function index(Request $request)
    {
        $query = SubOrder::where('seller_id', $request->user()->id)
            ->with(['order:id,order_number,status,created_at', 'items'])
            ->latest();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $subOrders = $query->get()->map(fn ($so) => $this->formatSellerSubOrder($so));

        return response()->json(['sub_orders' => $subOrders]);
    }

    public function show(Request $request, int $id)
    {
        $subOrder = SubOrder::where('seller_id', $request->user()->id)
            ->with(['order:id,order_number,status,created_at', 'items'])
            ->findOrFail($id);

        return response()->json(['sub_order' => $this->formatSellerSubOrder($subOrder)]);
    }

    public function updateStatus(Request $request, int $id)
    {
        $subOrder = SubOrder::where('seller_id', $request->user()->id)
            ->with(['order', 'items'])
            ->findOrFail($id);

        $data = $request->validate([
            'status' => ['required', Rule::in([
                'accepted',
                'packing',
                'dispatched_to_hub',
                'shortage_reported',
                'rejected',
            ])],
            'dispatch_note' => 'nullable|string|max:500',
            'courier_name' => 'nullable|string|max:120',
            'tracking_number' => 'nullable|string|max:120',
            'seller_remarks' => 'nullable|string|max:500',
            'fulfilled_items' => 'nullable|array',
            'fulfilled_items.*.id' => 'required_with:fulfilled_items|integer',
            'fulfilled_items.*.fulfilled_qty' => 'required_with:fulfilled_items|integer|min:0',
        ]);

        // Optionally update fulfilled quantities (e.g., partial shortage report)
        if (!empty($data['fulfilled_items'])) {
            $subtotal = 0;
            $tax = 0;
            foreach ($data['fulfilled_items'] as $entry) {
                $item = $subOrder->items->firstWhere('id', $entry['id']);
                if ($item) {
                    $qty = min((int) $entry['fulfilled_qty'], $item->quantity);
                    $taxable = round($item->unit_price * $qty, 2);
                    $itemTax = round($taxable * ($item->gst_rate / 100), 2);
                    $item->update([
                        'fulfilled_qty' => $qty,
                        'taxable_amount' => $taxable,
                        'tax_amount' => $itemTax,
                        'line_total' => round($taxable + $itemTax, 2),
                    ]);
                    $subtotal += $taxable;
                    $tax += $itemTax;
                }
            }
            $subOrder->subtotal = round($subtotal, 2);
            $subOrder->tax_amount = round($tax, 2);
            $subOrder->total_amount = round($subtotal + $tax, 2);
        }

        $subOrder->status = $data['status'];
        if (array_key_exists('dispatch_note', $data)) {
            $subOrder->dispatch_note = $data['dispatch_note'];
        }
        if (array_key_exists('courier_name', $data)) {
            $subOrder->courier_name = $data['courier_name'];
        }
        if (array_key_exists('tracking_number', $data)) {
            $subOrder->tracking_number = $data['tracking_number'];
        }
        if (array_key_exists('seller_remarks', $data)) {
            $subOrder->seller_remarks = $data['seller_remarks'];
        }

        if ($data['status'] === 'accepted' && !$subOrder->accepted_at) {
            $subOrder->accepted_at = now();
        }
        if ($data['status'] === 'dispatched_to_hub') {
            $subOrder->dispatched_at = now();
        }

        $subOrder->save();

        // Automatically sync Master Order lifecycle status
        $this->routing->syncMasterOrderStatus($subOrder->order);

        $sellerName = $request->user()->business_name ?: $request->user()->name;
        $statusLabel = str_replace('_', ' ', strtoupper($data['status']));

        $this->notifications->notifyAdmins(
            'sub_order_updated',
            "Sub-Order {$subOrder->sub_order_number} → {$statusLabel}",
            "Distributor {$sellerName} updated {$subOrder->sub_order_number} to {$statusLabel}." .
                (!empty($data['tracking_number']) ? " Tracking: {$data['tracking_number']}." : ''),
            ['in_app', 'email'],
            ['sub_order_id' => $subOrder->id, 'order_id' => $subOrder->order_id]
        );

        return response()->json([
            'message' => "Sub-order updated to {$statusLabel}.",
            'sub_order' => $this->formatSellerSubOrder($subOrder->fresh()->load(['order:id,order_number,status,created_at', 'items'])),
        ]);
    }

    protected function formatSellerSubOrder(SubOrder $so): array
    {
        return [
            'id' => $so->id,
            'sub_order_number' => $so->sub_order_number,
            'order_number' => $so->order?->order_number,
            'master_status' => $so->order?->status,
            'deliver_to' => 'SS Pharma Central Hub',
            'status' => $so->status,
            'subtotal' => $so->subtotal,
            'tax_amount' => $so->tax_amount,
            'total_amount' => $so->total_amount,
            'dispatch_note' => $so->dispatch_note,
            'courier_name' => $so->courier_name,
            'tracking_number' => $so->tracking_number,
            'seller_remarks' => $so->seller_remarks,
            'accepted_at' => $so->accepted_at,
            'dispatched_at' => $so->dispatched_at,
            'received_at' => $so->received_at,
            'created_at' => $so->created_at,
            'items' => $so->items,
        ];
    }
}
