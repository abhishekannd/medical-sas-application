import { useCallback, useEffect, useState } from 'react';
import { Truck, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatINR } from '../../utils/format';

export default function AdminLogistics() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ status: 'dispatched', delivery_partner: '', delivery_tracking_no: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders');
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openUpdate = (o) => {
    setEditing(o);
    setForm({
      status: o.status === 'dispatched' ? 'delivered' : 'dispatched',
      delivery_partner: o.delivery_partner || 'BlueDart Pharma Cold-Chain',
      delivery_tracking_no: o.delivery_tracking_no || '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch(`/admin/orders/${editing.id}/logistics`, form);
      toast.success(data.message);
      setEditing(null);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Logistics & Delivery Tracking"
      subtitle="Track outbound shipments from SS Pharma Central Hub to Buyers"
    >
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Buyer Destination</th>
                <th className="px-4 py-3">Delivery Partner / Tracking</th>
                <th className="px-4 py-3">Timeline</th>
                <th className="px-4 py-3 text-right">Order Value</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading shipments...</td></tr>
              ) : orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5 font-extrabold text-[#0e2030]">{o.order_number}</td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-800">{o.buyer?.business_name}</div>
                    <div className="text-[11px] text-slate-500">{o.buyer?.city}, {o.buyer?.state}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-700">{o.delivery_partner || '—'}</div>
                    <div className="font-mono text-[11px] text-slate-400">{o.delivery_tracking_no || 'Not assigned'}</div>
                  </td>
                  <td className="px-4 py-3.5 text-[11px] text-slate-500">
                    {o.delivered_at ? `Delivered ${formatDateTime(o.delivered_at)}` : o.dispatched_at ? `Dispatched ${formatDateTime(o.dispatched_at)}` : `Created ${formatDateTime(o.created_at)}`}
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-[#0e2030]">{formatINR(o.grand_total)}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-3.5 text-right">
                    {o.status !== 'delivered' && o.status !== 'cancelled' && (
                      <button onClick={() => openUpdate(o)} className="btn-secondary py-1.5 px-2.5 text-[11px]">
                        <Truck className="h-3.5 w-3.5" />
                        Update
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0e2030]">Update Logistics · {editing.order_number}</h2>
              <button onClick={() => setEditing(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="label">Delivery Status</label>
                <select className="input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  <option value="collected">Collected at Hub</option>
                  <option value="dispatched">Dispatched to Buyer</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>
              <div>
                <label className="label">Delivery Partner</label>
                <input className="input" value={form.delivery_partner} onChange={(e) => setForm((f) => ({ ...f, delivery_partner: e.target.value }))} />
              </div>
              <div>
                <label className="label">Tracking / LR Number</label>
                <input className="input" value={form.delivery_tracking_no} onChange={(e) => setForm((f) => ({ ...f, delivery_tracking_no: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-accent">{saving ? 'Saving...' : 'Save & Notify Buyer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
