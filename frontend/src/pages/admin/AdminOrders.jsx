import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, GitBranch, Search } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from '../../components/InvoiceModal';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';

export default function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders', {
        params: { search, status: statusFilter },
      });
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 200);
    return () => clearTimeout(t);
  }, [loadOrders]);

  const markReceived = async (subOrderId) => {
    setBusyId(`sub-${subOrderId}`);
    try {
      const { data } = await api.patch(`/admin/sub-orders/${subOrderId}/receive`);
      toast.success(data.message);
      loadOrders();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setBusyId(null);
    }
  };

  const generateInvoice = async (orderId) => {
    setBusyId(`inv-${orderId}`);
    try {
      const { data } = await api.post(`/admin/orders/${orderId}/generate-invoice`, { due_days: 15 });
      toast.success(data.message);
      setSelectedInvoice(data.invoice);
      loadOrders();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setBusyId(null);
    }
  };

  const viewInvoice = async (invoiceId) => {
    try {
      const { data } = await api.get(`/admin/invoices/${invoiceId}`);
      setSelectedInvoice(data.invoice);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <AppShell
      title="Order Ops & Automated Routing Tree"
      subtitle="Monitor every unified buyer order split across distributors — receive at hub & generate single SS Pharma GST bill"
    >
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search order # or buyer firm..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="routed">Routed</option>
          <option value="processing">Processing</option>
          <option value="partially_collected">Partially Collected</option>
          <option value="collected">Collected (Ready to Bill)</option>
          <option value="invoiced">Invoiced</option>
          <option value="dispatched">Dispatched</option>
          <option value="delivered">Delivered</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => <div key={i} className="card h-48 animate-pulse bg-slate-100" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No orders match your filter.</div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div key={order.id} className="card overflow-hidden">
              {/* Master Order Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-[#0e2030]/[0.03] px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-base font-extrabold text-[#0e2030]">{order.order_number}</span>
                    <StatusBadge status={order.status} />
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#2a6661]">
                      <GitBranch className="h-3 w-3" />
                      Split into {order.sub_orders?.length || 0} distributor(s)
                    </span>
                    <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      {order.payment_method === 'COD' ? 'Cash on Delivery (COD)' : (order.payment_method || 'COD')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Buyer: <strong>{order.buyer?.business_name}</strong> ({order.buyer?.city}, {order.buyer?.state}) ·{' '}
                    DL: {order.buyer?.drug_license_no} · Placed {formatDateTime(order.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Order Total</div>
                    <div className="text-lg font-extrabold text-[#0e2030]">{formatINR(order.grand_total)}</div>
                  </div>
                  {order.invoice ? (
                    <button onClick={() => viewInvoice(order.invoice.id)} className="btn-secondary py-2 text-xs">
                      <FileText className="h-3.5 w-3.5" />
                      {order.invoice.invoice_number}
                    </button>
                  ) : (
                    <button
                      onClick={() => generateInvoice(order.id)}
                      disabled={busyId === `inv-${order.id}`}
                      className="btn-accent py-2 text-xs"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {busyId === `inv-${order.id}` ? 'Generating...' : 'Generate SS Pharma Bill'}
                    </button>
                  )}
                </div>
              </div>

              {/* Routed Distributor Sub-Orders */}
              <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
                {(order.sub_orders || []).map((so) => (
                  <div
                    key={so.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-[#0e2030]">{so.sub_order_number}</div>
                          <div className="text-xs font-semibold text-[#2a6661]">
                            {so.seller?.business_name}
                          </div>
                        </div>
                        <StatusBadge status={so.status} />
                      </div>
                      <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                        {(so.items || []).map((item) => (
                          <li key={item.id} className="flex justify-between gap-2">
                            <span className="truncate">{item.medicine_name} × {item.fulfilled_qty || item.quantity}</span>
                            <span className="font-semibold text-slate-800">{formatINR(item.line_total)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <span className="text-xs font-extrabold text-[#0e2030]">{formatINR(so.total_amount)}</span>
                      {so.status !== 'received_at_hub' ? (
                        <button
                          onClick={() => markReceived(so.id)}
                          disabled={busyId === `sub-${so.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Received at Hub
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-emerald-600">✓ Collected</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </AppShell>
  );
}
