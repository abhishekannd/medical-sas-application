import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { daysUntil, formatDate, formatINR } from '../../utils/format';

export default function AdminInventory() {
  const toast = useToast();
  const [medicines, setMedicines] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [search, setSearch] = useState('');
  const [sellerId, setSellerId] = useState('');
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/inventory', {
        params: { search, seller_id: sellerId, filter },
      });
      setMedicines(data.medicines || []);
      setSellers(data.sellers || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [search, sellerId, filter, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <AppShell
      title="Stock & Expiry Monitoring"
      subtitle="Centralized oversight across all distributor inventories with low-stock & expiry alerts"
    >
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search medicine, batch, composition..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-auto" value={sellerId} onChange={(e) => setSellerId(e.target.value)}>
          <option value="">All Distributors</option>
          {sellers.map((s) => <option key={s.id} value={s.id}>{s.business_name}</option>)}
        </select>
        {[
          ['', 'All Stock'],
          ['low_stock', 'Low Stock'],
          ['expiring_soon', 'Expiring ≤ 90d'],
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilter(val)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
              filter === val ? 'bg-[#0e2030] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
                <th className="px-4 py-3">Medicine / Company</th>
                <th className="px-4 py-3">Distributor Owner</th>
                <th className="px-4 py-3">Batch / Expiry</th>
                <th className="px-4 py-3 text-right">PTR / MRP</th>
                <th className="px-4 py-3 text-right">Stock Qty</th>
                <th className="px-4 py-3">Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading stock...</td></tr>
              ) : medicines.map((med) => {
                const expDays = daysUntil(med.expiry_date);
                const expSoon = expDays !== null && expDays <= 90;
                const low = med.stock_qty <= med.low_stock_threshold;
                return (
                  <tr key={med.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0e2030]">{med.name}</div>
                      <div className="text-[11px] text-slate-500">{med.company?.name} · {med.category?.name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#2a6661]">{med.seller?.business_name}</div>
                      <div className="text-[11px] text-slate-400">{med.seller?.city}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-slate-700">{med.batch_number}</div>
                      <div className={`text-[11px] font-semibold ${expSoon ? 'text-rose-600' : 'text-slate-500'}`}>
                        {formatDate(med.expiry_date)} {expSoon ? `(${expDays}d left)` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-bold text-[#0e2030]">{formatINR(med.ptr)}</div>
                      <div className="text-[10px] text-slate-400">MRP {formatINR(med.mrp)}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-[#0e2030]">{med.stock_qty}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {low && <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-700">Low Stock</span>}
                        {expSoon && <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">Expiry Alert</span>}
                        {!low && !expSoon && <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Healthy</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
