import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Boxes, Clock, IndianRupee, PackageCheck, ArrowRight } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, formatINR } from '../../utils/format';

export default function SellerDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/seller/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  const m = data?.metrics || {};

  const kpis = [
    { label: 'My Active SKUs', value: m.active_products ?? 0, sub: `${m.total_products ?? 0} total listed`, icon: Boxes, color: 'text-[#2a6661] bg-teal-50' },
    { label: 'Pending Sub-Orders', value: m.pending_orders ?? 0, sub: `${m.in_progress_orders ?? 0} in progress`, icon: PackageCheck, color: 'text-amber-700 bg-amber-50' },
    { label: 'Fulfillment Value', value: formatINR(m.total_fulfillment_value ?? 0), sub: `${m.dispatched_orders ?? 0} dispatched/received`, icon: IndianRupee, color: 'text-[#0e2030] bg-slate-100' },
    { label: 'Stock / Expiry Alerts', value: (m.low_stock_count ?? 0) + (m.expiring_soon_count ?? 0), sub: `${m.low_stock_count ?? 0} low · ${m.expiring_soon_count ?? 0} expiring`, icon: AlertTriangle, color: 'text-rose-700 bg-rose-50' },
  ];

  return (
    <AppShell
      title="Distributor Dashboard"
      subtitle="Autonomous inventory control & routed sub-orders delivered to SS Pharma Central Hub"
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="card h-28 animate-pulse bg-slate-100" />)}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="card p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{k.label}</div>
                      <div className="mt-2 text-2xl font-extrabold text-[#0e2030]">{k.value}</div>
                      <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
                    </div>
                    <div className={`rounded-xl p-2.5 ${k.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Recent Routed Orders */}
            <div className="card overflow-hidden lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="text-base font-bold text-[#0e2030]">Recent Routed Sub-Orders</h2>
                <Link to="/seller/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2a6661] hover:underline">
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {(data?.recent_sub_orders || []).length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">No sub-orders routed yet.</div>
                ) : (
                  data.recent_sub_orders.map((so) => (
                    <div key={so.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50/50">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0e2030]">{so.sub_order_number}</span>
                          <StatusBadge status={so.status} />
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {so.items_count} item(s) · {formatDateTime(so.created_at)}
                        </div>
                      </div>
                      <div className="text-right font-extrabold text-[#0e2030]">
                        {formatINR(so.total_amount)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Low Stock Alerts */}
            <div className="card overflow-hidden lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0e2030]">
                  <Clock className="h-4 w-4 text-rose-600" />
                  Low Stock Watchlist
                </h2>
                <Link to="/seller/inventory" className="text-xs font-semibold text-[#2a6661] hover:underline">
                  Manage
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {(data?.low_stock_items || []).length === 0 ? (
                  <div className="p-8 text-center text-sm text-emerald-700">All medicines are well stocked!</div>
                ) : (
                  data.low_stock_items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between px-5 py-3.5">
                      <div>
                        <div className="text-sm font-semibold text-[#0e2030]">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          {item.company?.name} · Batch {item.batch_number} · Exp {formatDate(item.expiry_date)}
                        </div>
                      </div>
                      <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                        {item.stock_qty} left
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
