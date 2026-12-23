import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, FileText, Truck, ChevronDown, ChevronUp } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from '../../components/InvoiceModal';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';

const STEPS = ['routed', 'processing', 'collected', 'invoiced', 'dispatched', 'delivered'];

function stepIndex(status) {
  if (status === 'partially_collected') return 1.5;
  const idx = STEPS.indexOf(status);
  return idx >= 0 ? idx : 0;
}

export default function OrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/buyer/orders');
      setOrders(data.orders || []);
      if (data.orders?.length) setExpandedId(data.orders[0].id);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openInvoice = async (invoiceId) => {
    try {
      const { data } = await api.get(`/buyer/invoices/${invoiceId}`);
      setSelectedInvoice(data.invoice);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <AppShell
      title="My Orders & Real-Time Tracking"
      subtitle="Track every order fulfilled and billed centrally under SS Pharma"
    >
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => <div key={i} className="card h-40 animate-pulse bg-slate-100" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-[#0e2030]">No orders placed yet</h3>
          <p className="mt-1 text-sm text-slate-500">Your placed orders will appear here with real-time tracking.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const expanded = expandedId === order.id;
            const currentStep = stepIndex(order.status);
            return (
              <div key={order.id} className="card overflow-hidden">
                <div
                  className="flex flex-wrap items-center justify-between gap-4 p-5 cursor-pointer hover:bg-slate-50/50"
                  onClick={() => setExpandedId(expanded ? null : order.id)}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-extrabold text-[#0e2030]">{order.order_number}</span>
                      <StatusBadge status={order.status} />
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        Supplier: SS Pharma
                      </span>
                      <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {order.payment_method === 'COD' ? 'Cash on Delivery' : (order.payment_method || 'COD')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Placed {formatDateTime(order.created_at)} · {order.items?.length || 0} item(s)
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Grand Total</div>
                      <div className="text-lg font-extrabold text-[#0e2030]">{formatINR(order.grand_total)}</div>
                    </div>
                    {order.invoice && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openInvoice(order.invoice.id);
                        }}
                        className="btn-accent py-2 text-xs"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        View Bill
                      </button>
                    )}
                    {expanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                  </div>
                </div>

                {/* Progress Stepper */}
                <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {STEPS.map((st, idx) => {
                      const done = currentStep >= idx;
                      return (
                        <div key={st} className="flex flex-col gap-1">
                          <div className={`h-1.5 rounded-full ${done ? 'bg-[#2a6661]' : 'bg-slate-200'}`} />
                          <span className={`text-[10px] font-semibold uppercase tracking-wide ${done ? 'text-[#2a6661]' : 'text-slate-400'}`}>
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-slate-200 p-5">
                    {order.delivery_partner && (
                      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
                        <Truck className="h-4 w-4 text-sky-700" />
                        <span><strong>Logistics Partner:</strong> {order.delivery_partner}</span>
                        {order.delivery_tracking_no && (
                          <span><strong>Tracking #:</strong> <code className="font-mono">{order.delivery_tracking_no}</code></span>
                        )}
                      </div>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            <th className="py-2 pr-3">Medicine</th>
                            <th className="py-2 px-3">Batch / Exp</th>
                            <th className="py-2 px-3 text-right">PTR</th>
                            <th className="py-2 px-3 text-right">Qty</th>
                            <th className="py-2 px-3 text-right">GST</th>
                            <th className="py-2 pl-3 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(order.items || []).map((item) => (
                            <tr key={item.id}>
                              <td className="py-2.5 pr-3">
                                <div className="font-semibold text-[#0e2030]">{item.medicine_name}</div>
                                <div className="text-[11px] text-slate-500">{item.company_name} · {item.pack_size}</div>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{item.batch_number}</td>
                              <td className="py-2.5 px-3 text-right">{formatINR(item.unit_price)}</td>
                              <td className="py-2.5 px-3 text-right font-semibold">{item.fulfilled_qty || item.quantity}</td>
                              <td className="py-2.5 px-3 text-right text-slate-500">{item.gst_rate}%</td>
                              <td className="py-2.5 pl-3 text-right font-bold text-[#0e2030]">{formatINR(item.line_total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </AppShell>
  );
}
