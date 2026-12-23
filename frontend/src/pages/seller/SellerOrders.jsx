import { useCallback, useEffect, useState } from 'react';
import { PackageCheck, Truck, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';

export default function SellerOrders() {
  const toast = useToast();
  const [subOrders, setSubOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [dispatchModal, setDispatchModal] = useState(null);
  const [dispatchForm, setDispatchForm] = useState({
    status: 'dispatched_to_hub',
    courier_name: '',
    tracking_number: '',
    dispatch_note: '',
  });
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seller/sub-orders', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setSubOrders(data.sub_orders || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const quickUpdate = async (so, status) => {
    try {
      await api.patch(`/seller/sub-orders/${so.id}/status`, { status });
      toast.success(`Updated ${so.sub_order_number} to ${status.replace(/_/g, ' ')}`);
      loadOrders();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const openDispatch = (so) => {
    setDispatchModal(so);
    setDispatchForm({
      status: 'dispatched_to_hub',
      courier_name: so.courier_name || 'SS Express Van',
      tracking_number: so.tracking_number || '',
      dispatch_note: so.dispatch_note || '',
    });
  };

  const submitDispatch = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/seller/sub-orders/${dispatchModal.id}/status`, dispatchForm);
      toast.success(`Dispatch details saved for ${dispatchModal.sub_order_number}!`);
      setDispatchModal(null);
      loadOrders();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Routed Sub-Orders"
      subtitle="Orders automatically filtered & routed exclusively for your inventory — dispatch to SS Pharma Hub"
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          ['', 'All'],
          ['pending', 'Pending'],
          ['accepted', 'Accepted'],
          ['packing', 'Packing'],
          ['dispatched_to_hub', 'Dispatched to Hub'],
          ['received_at_hub', 'Received at Hub'],
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setStatusFilter(val)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              statusFilter === val
                ? 'bg-[#0e2030] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : subOrders.length === 0 ? (
        <div className="card p-12 text-center">
          <PackageCheck className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-[#0e2030]">No routed sub-orders found</h3>
        </div>
      ) : (
        <div className="space-y-4">
          {subOrders.map((so) => (
            <div key={so.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-extrabold text-[#0e2030]">{so.sub_order_number}</span>
                    <StatusBadge status={so.status} />
                    <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#2a6661]">
                      Deliver To: {so.deliver_to}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Master Ref: <code className="font-mono">{so.order_number}</code> · Routed {formatDateTime(so.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="mr-2 text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Sub-Order Value</div>
                    <div className="text-base font-extrabold text-[#0e2030]">{formatINR(so.total_amount)}</div>
                  </div>
                  {so.status === 'pending' && (
                    <button onClick={() => quickUpdate(so, 'accepted')} className="btn-accent py-2 text-xs">
                      Accept Order
                    </button>
                  )}
                  {so.status === 'accepted' && (
                    <button onClick={() => quickUpdate(so, 'packing')} className="btn-primary py-2 text-xs">
                      Start Packing
                    </button>
                  )}
                  {['accepted', 'packing'].includes(so.status) && (
                    <button onClick={() => openDispatch(so)} className="btn-accent py-2 text-xs">
                      <Truck className="h-3.5 w-3.5" />
                      Dispatch to Hub
                    </button>
                  )}
                </div>
              </div>

              {so.tracking_number && (
                <div className="border-b border-sky-100 bg-sky-50/70 px-5 py-2 text-xs text-sky-900">
                  <strong>Courier:</strong> {so.courier_name} · <strong>Tracking:</strong>{' '}
                  <code className="font-mono">{so.tracking_number}</code>
                  {so.dispatch_note && <> · <em>{so.dispatch_note}</em></>}
                </div>
              )}

              <div className="overflow-x-auto px-5 py-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-3">Medicine</th>
                      <th className="py-2 px-3">Batch</th>
                      <th className="py-2 px-3 text-right">PTR</th>
                      <th className="py-2 px-3 text-right">Qty</th>
                      <th className="py-2 pl-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {(so.items || []).map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 pr-3">
                          <div className="font-semibold text-[#0e2030]">{item.medicine_name}</div>
                          <div className="text-[11px] text-slate-500">{item.company_name} · {item.pack_size}</div>
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-600">{item.batch_number}</td>
                        <td className="py-2 px-3 text-right">{formatINR(item.unit_price)}</td>
                        <td className="py-2 px-3 text-right font-bold">{item.quantity}</td>
                        <td className="py-2 pl-3 text-right font-bold text-[#0e2030]">{formatINR(item.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dispatch Details Modal */}
      {dispatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0e2030]">Dispatch to SS Pharma Hub</h2>
              <button onClick={() => setDispatchModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-xs text-slate-500">
              Sub-Order <strong>{dispatchModal.sub_order_number}</strong>
            </p>
            <form onSubmit={submitDispatch} className="space-y-3.5">
              <div>
                <label className="label">Courier / Vehicle</label>
                <input
                  className="input"
                  required
                  value={dispatchForm.courier_name}
                  onChange={(e) => setDispatchForm((f) => ({ ...f, courier_name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Tracking / Challan Number</label>
                <input
                  className="input"
                  required
                  placeholder="e.g. HUB-DISP-1024"
                  value={dispatchForm.tracking_number}
                  onChange={(e) => setDispatchForm((f) => ({ ...f, tracking_number: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Dispatch Note / Remarks</label>
                <textarea
                  rows={2}
                  className="input"
                  placeholder="Cold-chain packed, sealed boxes..."
                  value={dispatchForm.dispatch_note}
                  onChange={(e) => setDispatchForm((f) => ({ ...f, dispatch_note: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDispatchModal(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-accent">
                  {saving ? 'Updating...' : 'Confirm Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
