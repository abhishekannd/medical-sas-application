import { useCallback, useEffect, useState } from 'react';
import { Edit2, ImageIcon, Plus, Search, Trash2, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { daysUntil, formatDate, formatINR } from '../../utils/format';

const EMPTY_FORM = {
  company_id: '',
  category_id: '',
  name: '',
  composition: '',
  hsn_code: '3004',
  pack_size: '10x10 Tablets',
  batch_number: '',
  expiry_date: '',
  mrp: '',
  ptr: '',
  gst_rate: 12,
  stock_qty: 100,
  min_order_qty: 5,
  low_stock_threshold: 25,
  is_active: true,
};

export default function SellerInventory() {
  const toast = useToast();
  const [medicines, setMedicines] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/catalog/meta').then(({ data }) => {
      setCompanies(data.companies || []);
      setCategories(data.categories || []);
    });
  }, []);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seller/medicines', { params: { search, filter } });
      setMedicines(data.medicines || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [search, filter, toast]);

  useEffect(() => {
    const t = setTimeout(loadMedicines, 200);
    return () => clearTimeout(t);
  }, [loadMedicines]);

  const openAdd = () => {
    setEditing(null);
    setImageFile(null);
    setImagePreview(null);
    setForm({
      ...EMPTY_FORM,
      company_id: companies[0]?.id || '',
      category_id: categories[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (med) => {
    setEditing(med);
    setImageFile(null);
    setImagePreview(med.image_url || null);
    setForm({
      company_id: med.company_id,
      category_id: med.category_id,
      name: med.name,
      composition: med.composition || '',
      hsn_code: med.hsn_code || '3004',
      pack_size: med.pack_size,
      batch_number: med.batch_number || '',
      expiry_date: med.expiry_date || '',
      mrp: med.mrp,
      ptr: med.ptr,
      gst_rate: med.gst_rate,
      stock_qty: med.stock_qty,
      min_order_qty: med.min_order_qty,
      low_stock_threshold: med.low_stock_threshold,
      is_active: med.is_active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== '') {
          fd.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : v);
        }
      });
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (editing) {
        await api.post(`/seller/medicines/${editing.id}?_method=PUT`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Medicine updated!');
      } else {
        await api.post('/seller/medicines', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Medicine added to your catalog!');
      }
      setModalOpen(false);
      loadMedicines();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const quickStockUpdate = async (med, stockQty) => {
    try {
      await api.patch(`/seller/medicines/${med.id}/stock`, { stock_qty: stockQty });
      toast.success(`Stock updated for ${med.name}`);
      loadMedicines();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleDelete = async (med) => {
    if (!window.confirm(`Remove "${med.name}" from your inventory?`)) return;
    try {
      await api.delete(`/seller/medicines/${med.id}`);
      toast.info('Medicine removed');
      loadMedicines();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AppShell
      title="My Medicine Inventory"
      subtitle="Proprietary isolated inventory — only you can add, edit, and update your stock"
    >
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search name, composition, batch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {[
            ['', 'All'],
            ['low_stock', 'Low Stock'],
            ['expiring_soon', 'Expiring ≤ 90d'],
            ['out_of_stock', 'Out of Stock'],
          ].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilter(val)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                filter === val
                  ? 'bg-[#0e2030] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button onClick={openAdd} className="btn-accent text-xs">
          <Plus className="h-4 w-4" />
          Add Medicine
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Medicine</th>
                <th className="px-4 py-3">Company / Category</th>
                <th className="px-4 py-3">Batch / Expiry</th>
                <th className="px-4 py-3 text-right">MRP / PTR</th>
                <th className="px-4 py-3 text-right">GST</th>
                <th className="px-4 py-3 text-center">Stock Qty</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading inventory...</td></tr>
              ) : medicines.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-500">No medicines found. Click "Add Medicine" to list stock.</td></tr>
              ) : (
                medicines.map((med) => {
                  const expDays = daysUntil(med.expiry_date);
                  const expiringSoon = expDays !== null && expDays <= 90;
                  const lowStock = med.stock_qty <= med.low_stock_threshold;
                  return (
                    <tr key={med.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {med.image_url ? (
                            <img src={med.image_url} alt={med.name} className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover" />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-[#0e2030]">{med.name}</div>
                            <div className="text-[11px] text-slate-500">{med.composition || med.pack_size} · HSN {med.hsn_code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-700">{med.company?.name}</div>
                        <div className="text-[11px] text-slate-500">{med.category?.name}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-slate-700">{med.batch_number}</div>
                        <div className={`text-[11px] font-semibold ${expiringSoon ? 'text-rose-600' : 'text-slate-500'}`}>
                          {formatDate(med.expiry_date)} {expiringSoon ? `(${expDays}d)` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="font-extrabold text-[#0e2030]">{formatINR(med.ptr)}</div>
                        <div className="text-[10px] text-slate-400 line-through">{formatINR(med.mrp)}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold">{med.gst_rate}%</td>
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="number"
                          min={0}
                          key={`${med.id}-${med.stock_qty}`}
                          defaultValue={med.stock_qty}
                          onBlur={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!Number.isNaN(val) && val !== med.stock_qty) quickStockUpdate(med, val);
                          }}
                          className={`mx-auto w-20 rounded-lg border px-2 py-1 text-center font-bold focus:outline-none ${
                            lowStock
                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                              : 'border-slate-300 bg-white text-[#0e2030]'
                          }`}
                        />
                        {lowStock && <div className="mt-0.5 text-[10px] font-bold text-rose-600">Low Stock</div>}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEdit(med)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0e2030]"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(med)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0e2030]">
                {editing ? 'Edit Medicine' : 'Add Medicine to Inventory'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Medicine Name</label>
                <input className="input" required value={form.name} onChange={set('name')} placeholder="e.g. Azee 500 Tablet" />
              </div>
              <div>
                <label className="label">Company / Manufacturer</label>
                <select className="input" required value={form.company_id} onChange={set('company_id')}>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Category</label>
                <select className="input" required value={form.category_id} onChange={set('category_id')}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Composition / Salt</label>
                <input className="input" value={form.composition} onChange={set('composition')} placeholder="e.g. Azithromycin 500mg" />
              </div>
              <div>
                <label className="label">Pack Size</label>
                <input className="input" required value={form.pack_size} onChange={set('pack_size')} />
              </div>
              <div>
                <label className="label">HSN Code</label>
                <input className="input" value={form.hsn_code} onChange={set('hsn_code')} />
              </div>
              <div>
                <label className="label">Batch Number</label>
                <input className="input" required value={form.batch_number} onChange={set('batch_number')} />
              </div>
              <div>
                <label className="label">Expiry Date</label>
                <input className="input" type="date" required value={form.expiry_date} onChange={set('expiry_date')} />
              </div>
              <div>
                <label className="label">MRP (₹)</label>
                <input className="input" type="number" step="0.01" required value={form.mrp} onChange={set('mrp')} />
              </div>
              <div>
                <label className="label">PTR / B2B Rate (₹)</label>
                <input className="input" type="number" step="0.01" required value={form.ptr} onChange={set('ptr')} />
              </div>
              <div>
                <label className="label">GST Rate (%)</label>
                <select className="input" value={form.gst_rate} onChange={set('gst_rate')}>
                  <option value={0}>0%</option>
                  <option value={5}>5%</option>
                  <option value={12}>12%</option>
                  <option value={18}>18%</option>
                  <option value={28}>28%</option>
                </select>
              </div>
              <div>
                <label className="label">Stock Quantity</label>
                <input className="input" type="number" min={0} required value={form.stock_qty} onChange={set('stock_qty')} />
              </div>
              <div>
                <label className="label">Min Order Qty</label>
                <input className="input" type="number" min={1} value={form.min_order_qty} onChange={set('min_order_qty')} />
              </div>
              <div>
                <label className="label">Low Stock Alert Threshold</label>
                <input className="input" type="number" min={0} value={form.low_stock_threshold} onChange={set('low_stock_threshold')} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Product Image (Optional · JPG/PNG/WebP, max 2MB)</label>
                <div className="flex items-center gap-4">
                  {imagePreview && (
                    <img src={imagePreview} alt="Preview" className="h-14 w-14 rounded-lg border border-slate-200 object-cover" />
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      setImageFile(file || null);
                      if (file) setImagePreview(URL.createObjectURL(file));
                    }}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-accent">
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
