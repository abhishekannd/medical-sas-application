import { useCallback, useEffect, useState } from 'react';
import { Check, Search, ShieldOff } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function AdminUsers() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: { role, status, search } });
      setUsers(data.users || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [role, status, search, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const updateStatus = async (user, nextStatus) => {
    try {
      const { data } = await api.patch(`/admin/users/${user.id}/status`, { status: nextStatus });
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <AppShell
      title="Users & Distributor Approvals"
      subtitle="Verify Drug License & GSTIN, approve distributors, and manage buyer/seller accounts"
    >
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search firm, name, DL, GSTIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All Roles</option>
          <option value="buyer">Buyers</option>
          <option value="seller">Sellers (Distributors)</option>
          <option value="admin">Admins</option>
        </select>
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="pending">Pending Approval</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Firm / Contact</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Compliance (DL / GSTIN)</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-center">Activity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading users...</td></tr>
              ) : users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5">
                    <div className="font-bold text-[#0e2030]">{u.business_name || u.name}</div>
                    <div className="text-[11px] text-slate-500">{u.name} · {u.email}</div>
                    <div className="text-[11px] text-slate-400">{u.phone}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600">
                    <div>DL: {u.drug_license_no || '—'}</div>
                    <div>GST: {u.gstin || '—'}</div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{u.city}, {u.state}</td>
                  <td className="px-4 py-3.5 text-center text-slate-600">
                    {u.role === 'seller' ? `${u.medicines_count} SKUs · ${u.sub_orders_count} SO` : u.role === 'buyer' ? `${u.orders_count} Orders` : 'HQ'}
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={u.status} /></td>
                  <td className="px-4 py-3.5 text-right">
                    {u.role !== 'admin' && (
                      <div className="inline-flex gap-1.5">
                        {u.status !== 'active' && (
                          <button
                            onClick={() => updateStatus(u, 'active')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                        {u.status === 'active' && (
                          <button
                            onClick={() => updateStatus(u, 'suspended')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <ShieldOff className="h-3.5 w-3.5" /> Suspend
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
