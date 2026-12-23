import { useEffect, useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function AdminSettings() {
  const toast = useToast();
  const [form, setForm] = useState({
    name: 'SS Pharma',
    gstin: '',
    dl_no: '',
    address: '',
    state: 'Uttar Pradesh',
    phone: '',
    email: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings')
      .then(({ data }) => {
        if (data.billing_entity) setForm(data.billing_entity);
      })
      .catch((err) => toast.error(extractError(err)));
  }, [toast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/admin/settings', form);
      toast.success(data.message);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AppShell
      title="SS Pharma Billing Entity Settings"
      subtitle="Master legal entity details stamped onto every consolidated GST tax invoice"
    >
      <div className="max-w-2xl">
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#2a6661]" />
          <span>
            Per blueprint compliance rules, every consolidated invoice issued to buyers carries this
            centralized billing identity exclusively.
          </span>
        </div>

        <form onSubmit={handleSave} className="card grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Billing Entity Name</label>
            <input className="input font-bold" required value={form.name} onChange={set('name')} />
          </div>
          <div>
            <label className="label">GSTIN</label>
            <input className="input font-mono" required value={form.gstin} onChange={set('gstin')} />
          </div>
          <div>
            <label className="label">State (for CGST/SGST vs IGST)</label>
            <input className="input" required value={form.state} onChange={set('state')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Drug License Numbers</label>
            <input className="input font-mono" required value={form.dl_no} onChange={set('dl_no')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Registered Hub Address</label>
            <textarea rows={2} className="input" required value={form.address} onChange={set('address')} />
          </div>
          <div>
            <label className="label">Billing Phone</label>
            <input className="input" value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="label">Billing Email</label>
            <input className="input" type="email" value={form.email} onChange={set('email')} />
          </div>
          <div className="sm:col-span-2 pt-2">
            <button type="submit" disabled={saving} className="btn-accent">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Billing Settings'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
