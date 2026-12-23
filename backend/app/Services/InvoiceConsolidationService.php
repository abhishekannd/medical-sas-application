<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Order;
use App\Models\PlatformSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InvoiceConsolidationService
{
    public function __construct(protected NotificationService $notifications)
    {
    }

    /**
     * Strict Requirement from Blueprint Page 6 & 10:
     * Only SS Pharma Admin can generate the final consolidated GST-ready invoice,
     * and ALL billing must be generated EXCLUSIVELY under the name "SS Pharma".
     * Zero distributor/seller identity is written onto invoice line items.
     */
    public function generateForOrder(Order $order, User $admin, ?string $notes = null, ?int $dueDays = 15): Invoice
    {
        return DB::transaction(function () use ($order, $admin, $notes, $dueDays) {
            $existing = Invoice::where('order_id', $order->id)->first();
            if ($existing) {
                throw ValidationException::withMessages([
                    'order' => ["Invoice {$existing->invoice_number} has already been generated for this order."],
                ]);
            }

            $order->load(['buyer', 'items']);
            if ($order->items->isEmpty()) {
                throw ValidationException::withMessages([
                    'order' => ['Cannot generate invoice for an order with no line items.'],
                ]);
            }

            $entity = PlatformSetting::getBillingEntity();
            $buyer = $order->buyer;

            // GST Rule: Intra-state => CGST + SGST (split 50/50); Inter-state => IGST
            $sameState = empty($buyer->state) || strcasecmp(trim($buyer->state), trim($entity['state'])) === 0;

            $year = now()->format('Y');
            $nextSeq = (Invoice::max('id') ?? 0) + 1;
            $invoiceNumber = sprintf('INV-SSP-%s-%04d', $year, $nextSeq);

            $subtotal = 0;
            $totalCgst = 0;
            $totalSgst = 0;
            $totalIgst = 0;

            $invoice = Invoice::create([
                'invoice_number' => $invoiceNumber,
                'order_id' => $order->id,
                'buyer_id' => $buyer->id,
                'generated_by' => $admin->id,
                'billing_entity_name' => $entity['name'], // Always "SS Pharma"
                'billing_entity_gstin' => $entity['gstin'],
                'billing_entity_dl_no' => $entity['dl_no'],
                'billing_entity_address' => $entity['address'],
                'billing_entity_state' => $entity['state'],
                'billing_entity_phone' => $entity['phone'],
                'billing_entity_email' => $entity['email'],
                'buyer_business_name' => $buyer->business_name ?: $buyer->name,
                'buyer_gstin' => $buyer->gstin,
                'buyer_dl_no' => $buyer->drug_license_no,
                'buyer_address' => $order->shipping_address ?: $buyer->address,
                'buyer_state' => $buyer->state ?: $entity['state'],
                'subtotal' => 0,
                'cgst_amount' => 0,
                'sgst_amount' => 0,
                'igst_amount' => 0,
                'tax_amount' => 0,
                'round_off' => 0,
                'grand_total' => 0,
                'payment_status' => 'unpaid',
                'paid_amount' => 0,
                'payment_mode' => $order->payment_method ?: 'COD',
                'issued_at' => now(),
                'due_date' => now()->addDays($dueDays ?? 15)->toDateString(),
                'notes' => $notes ?: 'All goods billed exclusively by SS Pharma. Subject to local jurisdiction.',
            ]);

            foreach ($order->items as $item) {
                $qty = $item->fulfilled_qty > 0 ? $item->fulfilled_qty : $item->quantity;
                $taxable = round($item->unit_price * $qty, 2);
                $gstAmount = round($taxable * ($item->gst_rate / 100), 2);

                if ($sameState) {
                    $cgst = round($gstAmount / 2, 2);
                    $sgst = round($gstAmount - $cgst, 2);
                    $igst = 0.00;
                } else {
                    $cgst = 0.00;
                    $sgst = 0.00;
                    $igst = $gstAmount;
                }

                $lineTotal = round($taxable + $cgst + $sgst + $igst, 2);

                InvoiceItem::create([
                    'invoice_id' => $invoice->id,
                    'medicine_name' => $item->medicine_name,
                    'company_name' => $item->company_name,
                    'hsn_code' => $item->hsn_code ?: '3004',
                    'pack_size' => $item->pack_size,
                    'batch_number' => $item->batch_number,
                    'expiry_date' => $item->expiry_date,
                    'mrp' => $item->mrp,
                    'unit_price' => $item->unit_price,
                    'quantity' => $qty,
                    'gst_rate' => $item->gst_rate,
                    'taxable_amount' => $taxable,
                    'cgst_amount' => $cgst,
                    'sgst_amount' => $sgst,
                    'igst_amount' => $igst,
                    'line_total' => $lineTotal,
                ]);

                $subtotal += $taxable;
                $totalCgst += $cgst;
                $totalSgst += $sgst;
                $totalIgst += $igst;
            }

            $taxTotal = round($totalCgst + $totalSgst + $totalIgst, 2);
            $exactGrand = round($subtotal + $taxTotal, 2);
            $roundedGrand = round($exactGrand);
            $roundOff = round($roundedGrand - $exactGrand, 2);

            $invoice->update([
                'subtotal' => round($subtotal, 2),
                'cgst_amount' => round($totalCgst, 2),
                'sgst_amount' => round($totalSgst, 2),
                'igst_amount' => round($totalIgst, 2),
                'tax_amount' => $taxTotal,
                'round_off' => $roundOff,
                'grand_total' => $roundedGrand,
            ]);

            // Update master order totals & status
            $order->update([
                'status' => 'invoiced',
                'subtotal' => round($subtotal, 2),
                'tax_amount' => $taxTotal,
                'grand_total' => $roundedGrand,
            ]);

            // Omni-channel notification to Buyer
            $this->notifications->notify(
                $buyer,
                'invoice_generated',
                "Consolidated SS Pharma Bill Ready: {$invoice->invoice_number}",
                "Your GST-ready consolidated bill {$invoice->invoice_number} for Order {$order->order_number} (Amount: Rs. " . number_format($roundedGrand, 2) . ") issued by SS Pharma is now available for download.",
                ['in_app', 'email', 'whatsapp', 'sms'],
                ['invoice_id' => $invoice->id, 'order_id' => $order->id]
            );

            return $invoice->load('items');
        });
    }
}
