import { Printer, X, ShieldCheck, Pill } from 'lucide-react';
import { formatDate, formatINR } from '../utils/format';
import StatusBadge from './StatusBadge';

/**
 * GST-Ready Consolidated Tax Invoice Modal
 * STRICT REQUIREMENT (Blueprint Page 6 & 12):
 * Generated exclusively under the name "SS Pharma" — zero distributor identity shown!
 */
export default function InvoiceModal({ invoice, onClose }) {
  if (!invoice) return null;

  const isInterState = Number(invoice.igst_amount || 0) > 0;
  const balance = Math.max(0, Number(invoice.grand_total) - Number(invoice.paid_amount || 0));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Top Action Bar */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#2a6661]" />
            <span className="text-sm font-bold text-[#0e2030]">
              Tax Invoice · {invoice.invoice_number}
            </span>
            <StatusBadge status={invoice.payment_status} />
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="btn-accent py-2 text-xs">
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable GST Invoice Body */}
        <div id="printable-invoice" className="overflow-y-auto p-6 sm:p-8">
          <div className="rounded-xl border border-slate-300 bg-white">
            {/* Header Exclusively Under SS Pharma */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-300 bg-[#0e2030] p-6 text-white sm:flex-row sm:items-start">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2a6661]">
                    <Pill className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-extrabold tracking-tight">
                      {invoice.billing_entity_name || 'SS Pharma'}
                    </h2>
                    <p className="text-xs font-medium uppercase tracking-widest text-teal-300">
                      Consolidated GST Tax Invoice
                    </p>
                  </div>
                </div>
                <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-300">
                  {invoice.billing_entity_address}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-200">
                  <span><strong>GSTIN:</strong> {invoice.billing_entity_gstin}</span>
                  <span><strong>DL No:</strong> {invoice.billing_entity_dl_no}</span>
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  {invoice.billing_entity_phone} · {invoice.billing_entity_email}
                </div>
              </div>

              <div className="rounded-lg bg-white/10 p-3.5 text-left text-xs sm:text-right">
                <div className="text-[10px] uppercase tracking-wider text-teal-300">Invoice Number</div>
                <div className="text-base font-bold text-white">{invoice.invoice_number}</div>
                <div className="mt-2 text-slate-300">
                  <div><strong>Order Ref:</strong> {invoice.order?.order_number || `#${invoice.order_id}`}</div>
                  <div><strong>Issued:</strong> {formatDate(invoice.issued_at)}</div>
                  <div><strong>Due Date:</strong> {formatDate(invoice.due_date)}</div>
                  <div><strong>Supply:</strong> {isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}</div>
                </div>
              </div>
            </div>

            {/* Billed To */}
            <div className="grid gap-4 border-b border-slate-200 p-5 sm:grid-cols-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Billed To (Buyer)</div>
                <div className="mt-1 text-sm font-bold text-[#0e2030]">{invoice.buyer_business_name}</div>
                <div className="mt-0.5 text-xs text-slate-600">{invoice.buyer_address}</div>
                <div className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-slate-700">
                  <span><strong>GSTIN:</strong> {invoice.buyer_gstin || 'Unregistered'}</span>
                  <span><strong>DL No:</strong> {invoice.buyer_dl_no || '—'}</span>
                </div>
                <div className="text-xs text-slate-600"><strong>Place of Supply:</strong> {invoice.buyer_state}</div>
              </div>
              <div className="flex flex-col justify-between rounded-lg bg-slate-50 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Payment Status</span>
                  <StatusBadge status={invoice.payment_status} />
                </div>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Paid Amount</span>
                    <span className="font-semibold text-emerald-700">{formatINR(invoice.paid_amount)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Balance Due</span>
                    <span className="font-bold text-rose-700">{formatINR(balance)}</span>
                  </div>
                  {invoice.payment_reference && (
                    <div className="flex justify-between text-slate-500">
                      <span>Last Ref ({invoice.payment_mode})</span>
                      <span className="font-mono">{invoice.payment_reference}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Items Table (NO Distributor/Seller Column — Exclusively SS Pharma) */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/80 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Medicine / Company</th>
                    <th className="px-3 py-2.5">HSN</th>
                    <th className="px-3 py-2.5">Batch / Exp</th>
                    <th className="px-3 py-2.5 text-right">MRP</th>
                    <th className="px-3 py-2.5 text-right">PTR Rate</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3 py-2.5 text-right">Taxable</th>
                    <th className="px-3 py-2.5 text-right">GST %</th>
                    <th className="px-3 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(invoice.items || []).map((item, idx) => (
                    <tr key={item.id || idx} className="hover:bg-slate-50/50">
                      <td className="px-3 py-2.5 text-slate-400">{idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#0e2030]">{item.medicine_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.company_name} · {item.pack_size}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-600">{item.hsn_code}</td>
                      <td className="px-3 py-2.5 text-slate-600">
                        <div className="font-mono text-[11px]">{item.batch_number || '—'}</div>
                        <div className="text-[10px] text-slate-400">{formatDate(item.expiry_date)}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-500">{formatINR(item.mrp)}</td>
                      <td className="px-3 py-2.5 text-right font-medium">{formatINR(item.unit_price)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{item.quantity}</td>
                      <td className="px-3 py-2.5 text-right">{formatINR(item.taxable_amount)}</td>
                      <td className="px-3 py-2.5 text-right text-slate-600">{Number(item.gst_rate)}%</td>
                      <td className="px-3 py-2.5 text-right font-bold text-[#0e2030]">{formatINR(item.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Breakdown */}
            <div className="grid gap-4 border-t border-slate-300 bg-slate-50/70 p-5 sm:grid-cols-2">
              <div className="text-xs text-slate-600">
                <div className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
                  Terms & Declaration
                </div>
                <p className="mt-1.5 leading-relaxed">
                  {invoice.notes || 'All goods supplied and billed exclusively under the name SS Pharma.'}
                </p>
                <p className="mt-3 text-[11px] font-medium text-slate-500">
                  This is a computer-generated GST tax invoice issued exclusively by{' '}
                  <strong className="text-[#0e2030]">SS Pharma</strong>.
                </p>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Subtotal</span>
                  <span className="font-medium">{formatINR(invoice.subtotal)}</span>
                </div>
                {!isInterState ? (
                  <>
                    <div className="flex justify-between text-slate-600">
                      <span>CGST</span>
                      <span>{formatINR(invoice.cgst_amount)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>SGST</span>
                      <span>{formatINR(invoice.sgst_amount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-slate-600">
                    <span>IGST</span>
                    <span>{formatINR(invoice.igst_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Round Off</span>
                  <span>{formatINR(invoice.round_off)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-slate-300 pt-2.5 text-base font-extrabold text-[#0e2030]">
                  <span>Grand Total</span>
                  <span>{formatINR(invoice.grand_total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
