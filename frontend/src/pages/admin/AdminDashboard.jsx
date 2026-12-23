import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  FileText,
  IndianRupee,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';

const COLORS = ['#0e2030', '#2a6661', '#559e96', '#3b82f6', '#f59e0b', '#10b981'];

export default function AdminDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  const m = data?.metrics || {};

  const kpis = [
    {
      label: 'Gross Order Value',
      value: formatINR(m.gross_order_value ?? 0),
      sub: `${m.total_orders ?? 0} master orders`,
      icon: ClipboardList,
      color: 'bg-[#0e2030] text-white',
    },
    {
      label: 'Invoiced / Collected',
      value: formatINR(m.collected_payments ?? 0),
      sub: `${formatINR(m.pending_receivables ?? 0)} receivables`,
      icon: IndianRupee,
      color: 'bg-teal-50 text-[#2a6661]',
    },
    {
      label: 'Active Ecosystem',
      value: `${m.active_buyers ?? 0}B · ${m.active_sellers ?? 0}S`,
      sub: `${m.pending_approvals ?? 0} pending approvals`,
      icon: Users,
      color: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Stock / Expiry Alerts',
      value: (m.low_stock_alerts ?? 0) + (m.expiry_alerts ?? 0),
      sub: `${m.low_stock_alerts ?? 0} low · ${m.expiry_alerts ?? 0} expiring ≤90d`,
      icon: AlertTriangle,
      color: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <AppShell
      title="SS Pharma Admin Control Center"
      subtitle="Central oversight, automated routing visibility, consolidated billing & platform analytics"
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="card h-28 animate-pulse bg-slate-100" />)}
        </div>
      ) : (
        <>
          {/* Action Banners */}
          {(m.ready_to_invoice > 0 || m.pending_approvals > 0) && (
            <div className="mb-5 grid gap-3 md:grid-cols-2">
              {m.ready_to_invoice > 0 && (
                <Link
                  to="/admin/orders"
                  className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 transition hover:bg-teal-100/70"
                >
                  <div className="flex items-center gap-2.5 font-semibold">
                    <FileText className="h-4 w-4 text-[#2a6661]" />
                    <span>{m.ready_to_invoice} collected order(s) ready for SS Pharma GST billing!</span>
                  </div>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              {m.pending_approvals > 0 && (
                <Link
                  to="/admin/users"
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition hover:bg-amber-100/70"
                >
                  <div className="flex items-center gap-2.5 font-semibold">
                    <Users className="h-4 w-4 text-amber-700" />
                    <span>{m.pending_approvals} distributor application(s) awaiting approval</span>
                  </div>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="card p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{k.label}</div>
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

          {/* Analytics Charts (Phase 2 Analytics Preview) */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="card p-5 lg:col-span-7">
              <h3 className="text-base font-bold text-[#0e2030]">Revenue by Therapeutic Category</h3>
              <p className="mb-4 text-xs text-slate-500">Consolidated order line-item value (INR)</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.category_breakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Bar dataKey="revenue" fill="#2a6661" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5 lg:col-span-5">
              <h3 className="text-base font-bold text-[#0e2030]">Order Lifecycle Breakdown</h3>
              <p className="mb-4 text-xs text-slate-500">Distribution across fulfillment stages</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.orders_by_status || []}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {(data?.orders_by_status || []).map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs">
                {(data?.orders_by_status || []).map((entry, idx) => (
                  <span key={entry.status} className="inline-flex items-center gap-1.5 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    {entry.label} ({entry.count})
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Distributor Performance + Recent Orders */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="card overflow-hidden lg:col-span-6">
              <div className="border-b border-slate-100 px-5 py-4">
                <h3 className="text-base font-bold text-[#0e2030]">Distributor Fulfillment Performance</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-2.5">Distributor</th>
                      <th className="px-4 py-2.5 text-center">Routed</th>
                      <th className="px-4 py-2.5 text-center">At Hub</th>
                      <th className="px-5 py-2.5 text-right">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data?.seller_performance || []).map((s) => (
                      <tr key={s.seller_id}>
                        <td className="px-5 py-3">
                          <div className="font-bold text-[#0e2030]">{s.business_name}</div>
                          <div className="text-[11px] text-slate-500">{s.city}</div>
                        </td>
                        <td className="px-4 py-3 text-center font-semibold">{s.sub_orders}</td>
                        <td className="px-4 py-3 text-center font-semibold text-emerald-700">{s.fulfilled}</td>
                        <td className="px-5 py-3 text-right font-extrabold text-[#0e2030]">{formatINR(s.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card overflow-hidden lg:col-span-6">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h3 className="text-base font-bold text-[#0e2030]">Recent Master Orders</h3>
                <Link to="/admin/orders" className="text-xs font-semibold text-[#2a6661] hover:underline">
                  Manage All
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {(data?.recent_orders || []).map((o) => (
                  <div key={o.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#0e2030]">{o.order_number}</span>
                        <StatusBadge status={o.status} />
                      </div>
                      <div className="text-xs text-slate-500">
                        {o.buyer?.business_name} · {o.sub_orders?.length || 0} routed sub-order(s)
                      </div>
                    </div>
                    <div className="text-right font-extrabold text-[#0e2030] text-sm">
                      {formatINR(o.grand_total)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
