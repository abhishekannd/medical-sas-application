import { useEffect, useState } from 'react';
import { FileText, Printer } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from '../../components/InvoiceModal';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

export default function InvoicesPage() {
  const toast = useToast();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/buyer/invoices')
      .then(({ data }) => setInvoices(data.invoices || []))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  return (
    <AppShell
      title="SS Pharma Bills & Invoices"
      subtitle="All GST-ready consolidated bills issued exclusively under SS Pharma"
    >
      {loading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : invoices.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-[#0e2030]">No invoices generated yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Once SS Pharma consolidates your order, your GST tax invoice will appear here.
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-5 py-3.5">Order Ref</th>
                  <th className="px-5 py-3.5">Issued By</th>
                  <th className="px-5 py-3.5">Date / Due</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4 font-bold text-[#0e2030]">{inv.invoice_number}</td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">{inv.order?.order_number}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-[#0e2030] px-2 py-0.5 text-[11px] font-bold text-white">
                        {inv.billing_entity_name || 'SS Pharma'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      <div>{formatDate(inv.issued_at)}</div>
                      <div className="text-[11px] text-slate-400">Due {formatDate(inv.due_date)}</div>
                    </td>
                    <td className="px-5 py-4 text-right font-extrabold text-[#0e2030]">
                      {formatINR(inv.grand_total)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={inv.payment_status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelected(inv)}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        View / PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <InvoiceModal invoice={selected} onClose={() => setSelected(null)} />
    </AppShell>
  );
}
