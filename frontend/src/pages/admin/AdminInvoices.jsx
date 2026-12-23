import { useCallback, useEffect, useState } from 'react';
import { IndianRupee, Printer, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from '../../components/InvoiceModal';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

export default function AdminInvoices() {
  const toast = useToast();
  const [invoices, setInvoices] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', mode: 'NEFT/RTGS', reference_no: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/invoices', {
        params: filter ? { payment_status: filter } : {},
      });
      setInvoices(data.invoices || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const openPay = (inv) => {
    const balance = Math.max(0, Number(inv.grand_total) - Number(inv.paid_amount));
    setPayModal(inv);
    setPayForm({ amount: balance.toFixed(2), mode: 'NEFT/RTGS', reference_no: '', notes: '' });
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post(`/admin/invoices/${payModal.id}/payments`, {
        ...payForm,
        amount: Number(payForm.amount),
      });
      toast.success(data.message);
      setPayModal(null);
      loadInvoices();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Consolidated Billing & Payments"
      subtitle="GST-ready invoices generated exclusively under SS Pharma + B2B payment ledger"
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          ['', 'All Invoices'],
          ['unpaid', 'Unpaid'],
          ['partial', 'Partially Paid'],
          ['paid', 'Paid'],
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilter(val)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              filter === val ? 'bg-[#0e2030] text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Buyer Firm</th>
                <th className="px-4 py-3">Issued / Due</th>
                <th className="px-4 py-3 text-right">Taxable / GST</th>
                <th className="px-4 py-3 text-right">Grand Total</th>
                <th className="px-4 py-3 text-right">Paid / Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={8} className="p-8 text-center text-slate-400">Loading invoices...</td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-slate-500">No invoices found.</td></tr>
              ) : (
                invoices.map((inv) => {
                  const balance = Math.max(0, Number(inv.grand_total) - Number(inv.paid_amount));
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#0e2030]">{inv.invoice_number}</div>
                        <div className="font-mono text-[10px] text-slate-400">{inv.order?.order_number}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-800">{inv.buyer_business_name}</div>
                        <div className="text-[11px] text-slate-500">{inv.buyer_state}</div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <div>{formatDate(inv.issued_at)}</div>
                        <div className="text-[10px] text-slate-400">Due {formatDate(inv.due_date)}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600">
                        <div>{formatINR(inv.subtotal)}</div>
                        <div className="text-[10px] text-slate-400">GST {formatINR(inv.tax_amount)}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-[#0e2030]">
                        {formatINR(inv.grand_total)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="font-semibold text-emerald-700">{formatINR(inv.paid_amount)}</div>
                        {balance > 0 && <div className="text-[10px] font-bold text-rose-600">Due {formatINR(balance)}</div>}
                      </td>
                      <td className="px-4 py-3.5"><StatusBadge status={inv.payment_status} /></td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button onClick={() => setSelected(inv)} className="btn-secondary py-1.5 px-2.5 text-[11px]">
                            <Printer className="h-3.5 w-3.5" />
                            PDF
                          </button>
                          {inv.payment_status !== 'paid' && (
                            <button onClick={() => openPay(inv)} className="btn-accent py-1.5 px-2.5 text-[11px]">
                              <IndianRupee className="h-3.5 w-3.5" />
                              Record Pay
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0e2030]">Record B2B Payment</h2>
              <button onClick={() => setPayModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-xs text-slate-500">
              Invoice <strong>{payModal.invoice_number}</strong> · {payModal.buyer_business_name}
            </p>
            <form onSubmit={submitPayment} className="space-y-3.5">
              <div>
                <label className="label">Amount Received (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="input"
                  value={payForm.amount}
                  onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Payment Mode</label>
                <select
                  className="input"
                  value={payForm.mode}
                  onChange={(e) => setPayForm((f) => ({ ...f, mode: e.target.value }))}
                >
                  <option value="NEFT/RTGS">NEFT / RTGS</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="COD">Cash on Delivery</option>
                  <option value="ONLINE_GATEWAY">Online Payment Gateway</option>
                </select>
              </div>
              <div>
                <label className="label">UTR / Reference Number</label>
                <input
                  className="input"
                  placeholder="e.g. UTR98234120"
                  value={payForm.reference_no}
                  onChange={(e) => setPayForm((f) => ({ ...f, reference_no: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Notes</label>
                <input
                  className="input"
                  value={payForm.notes}
                  onChange={(e) => setPayForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPayModal(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-accent">
                  {saving ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <InvoiceModal invoice={selected} onClose={() => setSelected(null)} />
    </AppShell>
  );
}
