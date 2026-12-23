import { useCallback, useEffect, useState } from 'react';
import { Mail, MessageCircle, Smartphone, Bell } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';

export default function AdminCommunications() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [counts, setCounts] = useState({});
  const [channel, setChannel] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/notifications', {
        params: channel ? { channel } : {},
      });
      setLogs(data.logs || []);
      setCounts(data.counts || {});
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [channel, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const tabs = [
    ['', 'All Channels', counts.all, Bell],
    ['in_app', 'In-App', counts.in_app, Bell],
    ['whatsapp', 'WhatsApp', counts.whatsapp, MessageCircle],
    ['sms', 'SMS', counts.sms, Smartphone],
    ['email', 'Email', counts.email, Mail],
  ];

  return (
    <AppShell
      title="Omni-Channel Communications Log"
      subtitle="Unified notification routing across In-App, WhatsApp, SMS, and Email gateways"
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {tabs.map(([val, label, count, Icon]) => (
          <button
            key={val}
            onClick={() => setChannel(val)}
            className={`card flex items-center justify-between p-4 text-left transition ${
              channel === val ? 'border-[#2a6661] ring-2 ring-[#2a6661]/20' : 'hover:border-slate-300'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#0e2030]">{count ?? 0}</div>
            </div>
            <Icon className="h-5 w-5 text-[#2a6661]" />
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Event / Title</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Loading logs...</td></tr>
              ) : logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3"><StatusBadge status={l.channel} /></td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0e2030]">{l.user?.business_name || l.recipient}</div>
                    <div className="font-mono text-[10px] text-slate-400">{l.recipient}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-800">{l.title}</div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">{l.event_type}</div>
                  </td>
                  <td className="max-w-sm px-4 py-3 text-slate-600">{l.message}</td>
                  <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTime(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
