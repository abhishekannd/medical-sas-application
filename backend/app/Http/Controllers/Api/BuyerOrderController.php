<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Order;
use App\Services\OrderRoutingService;
use Illuminate\Http\Request;

class BuyerOrderController extends Controller
{
    public function __construct(protected OrderRoutingService $routing)
    {
    }

    public function checkout(Request $request)
    {
        $data = $request->validate([
            'shipping_address' => 'nullable|string|max:500',
            'notes' => 'nullable|string|max:500',
            'payment_method' => 'nullable|string|in:COD,NEFT/RTGS,UPI,CREDIT',
        ]);

        $order = $this->routing->checkout(
            $request->user(),
            $data['shipping_address'] ?? null,
            $data['notes'] ?? null,
            $data['payment_method'] ?? 'COD'
        );

        return response()->json([
            'message' => "Order {$order->order_number} placed successfully under SS Pharma!",
            'order' => $this->formatBuyerOrder($order),
        ], 201);
    }

    public function index(Request $request)
    {
        $orders = Order::where('buyer_id', $request->user()->id)
            ->with(['items', 'invoice:id,order_id,invoice_number,grand_total,payment_status,issued_at'])
            ->latest()
            ->get()
            ->map(fn ($order) => $this->formatBuyerOrder($order));

        return response()->json(['orders' => $orders]);
    }

    public function show(Request $request, int $id)
    {
        $order = Order::where('buyer_id', $request->user()->id)
            ->with(['items', 'invoice.items'])
            ->findOrFail($id);

        return response()->json(['order' => $this->formatBuyerOrder($order)]);
    }

    public function invoices(Request $request)
    {
        $invoices = Invoice::where('buyer_id', $request->user()->id)
            ->with(['items', 'order:id,order_number,status'])
            ->latest('issued_at')
            ->get();

        return response()->json(['invoices' => $invoices]);
    }

    public function showInvoice(Request $request, int $id)
    {
        $invoice = Invoice::where('buyer_id', $request->user()->id)
            ->with(['items', 'order:id,order_number,status,shipping_address', 'payments:id,invoice_id,amount,mode,reference_no,paid_at,status'])
            ->findOrFail($id);

        return response()->json(['invoice' => $invoice]);
    }

    /**
     * Strictly hides distributor/seller identities on buyer-facing order responses.
     * Buyers interact solely with SS Pharma as their unified supplier.
     */
    protected function formatBuyerOrder(Order $order): array
    {
        return [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'status' => $order->status,
            'subtotal' => $order->subtotal,
            'tax_amount' => $order->tax_amount,
            'grand_total' => $order->grand_total,
            'shipping_address' => $order->shipping_address,
            'notes' => $order->notes,
            'payment_method' => $order->payment_method ?: 'COD',
            'delivery_partner' => $order->delivery_partner,
            'delivery_tracking_no' => $order->delivery_tracking_no,
            'dispatched_at' => $order->dispatched_at,
            'delivered_at' => $order->delivered_at,
            'created_at' => $order->created_at,
            'billing_entity' => 'SS Pharma',
            'items' => $order->items->map(fn ($item) => [
                'id' => $item->id,
                'medicine_name' => $item->medicine_name,
                'company_name' => $item->company_name,
                'category_name' => $item->category_name,
                'composition' => $item->composition,
                'hsn_code' => $item->hsn_code,
                'pack_size' => $item->pack_size,
                'batch_number' => $item->batch_number,
                'expiry_date' => $item->expiry_date?->format('Y-m-d'),
                'mrp' => $item->mrp,
                'unit_price' => $item->unit_price,
                'gst_rate' => $item->gst_rate,
                'quantity' => $item->quantity,
                'fulfilled_qty' => $item->fulfilled_qty,
                'taxable_amount' => $item->taxable_amount,
                'tax_amount' => $item->tax_amount,
                'line_total' => $item->line_total,
            ]),
            'invoice' => $order->invoice,
        ];
    }
}
