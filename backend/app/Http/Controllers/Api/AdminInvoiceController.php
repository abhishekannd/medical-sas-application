<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\Payment;
use App\Services\InvoiceConsolidationService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminInvoiceController extends Controller
{
    public function __construct(
        protected InvoiceConsolidationService $invoices,
        protected NotificationService $notifications
    ) {
    }

    public function index(Request $request)
    {
        $query = Invoice::with([
            'buyer:id,name,business_name,email,phone,city',
            'order:id,order_number,status',
            'items',
            'payments',
        ])->latest('issued_at');

        if ($status = $request->query('payment_status')) {
            $query->where('payment_status', $status);
        }

        return response()->json(['invoices' => $query->get()]);
    }

    public function show(int $id)
    {
        $invoice = Invoice::with([
            'buyer:id,name,business_name,email,phone,city,state',
            'order:id,order_number,status,shipping_address',
            'items',
            'payments.recorder:id,name',
        ])->findOrFail($id);

        return response()->json(['invoice' => $invoice]);
    }

    public function generate(Request $request, int $orderId)
    {
        $data = $request->validate([
            'notes' => 'nullable|string|max:500',
            'due_days' => 'nullable|integer|min:0|max:180',
        ]);

        $order = Order::findOrFail($orderId);
        $invoice = $this->invoices->generateForOrder(
            $order,
            $request->user(),
            $data['notes'] ?? null,
            $data['due_days'] ?? 15
        );

        return response()->json([
            'message' => "Consolidated SS Pharma invoice {$invoice->invoice_number} generated!",
            'invoice' => $invoice->load(['buyer', 'order', 'items', 'payments']),
        ], 201);
    }

    public function recordPayment(Request $request, int $invoiceId)
    {
        $invoice = Invoice::with('buyer')->findOrFail($invoiceId);

        $data = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'mode' => ['required', Rule::in(['NEFT/RTGS', 'UPI', 'CHEQUE', 'COD', 'BANK_TRANSFER', 'CREDIT_NOTE', 'ONLINE_GATEWAY'])],
            'reference_no' => 'nullable|string|max:120',
            'notes' => 'nullable|string|max:500',
        ]);

        $balance = round($invoice->grand_total - $invoice->paid_amount, 2);
        if ($data['amount'] > $balance + 0.01) {
            return response()->json([
                'message' => "Payment exceeds remaining balance of Rs. " . number_format($balance, 2) . ".",
            ], 422);
        }

        $payment = Payment::create([
            'invoice_id' => $invoice->id,
            'buyer_id' => $invoice->buyer_id,
            'recorded_by' => $request->user()->id,
            'amount' => $data['amount'],
            'mode' => $data['mode'],
            'reference_no' => $data['reference_no'] ?? null,
            'status' => 'completed',
            'notes' => $data['notes'] ?? null,
            'paid_at' => now(),
        ]);

        $newPaid = round($invoice->paid_amount + $data['amount'], 2);
        $newStatus = $newPaid >= ($invoice->grand_total - 0.01) ? 'paid' : 'partial';

        $invoice->update([
            'paid_amount' => $newPaid,
            'payment_status' => $newStatus,
            'payment_mode' => $data['mode'],
            'payment_reference' => $data['reference_no'] ?? $invoice->payment_reference,
            'paid_at' => $newStatus === 'paid' ? now() : $invoice->paid_at,
        ]);

        $this->notifications->notify(
            $invoice->buyer,
            'payment_recorded',
            "Payment Received: {$invoice->invoice_number}",
            "SS Pharma recorded a payment of Rs. " . number_format($data['amount'], 2) . " via {$data['mode']} against invoice {$invoice->invoice_number}. Status: " . strtoupper($newStatus) . ".",
            ['in_app', 'email', 'sms', 'whatsapp'],
            ['invoice_id' => $invoice->id, 'payment_id' => $payment->id]
        );

        return response()->json([
            'message' => 'Payment recorded successfully.',
            'payment' => $payment,
            'invoice' => $invoice->fresh()->load(['buyer', 'items', 'payments']),
        ]);
    }
}
