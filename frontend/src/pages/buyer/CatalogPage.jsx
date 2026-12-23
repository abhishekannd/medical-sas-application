import { useCallback, useEffect, useState } from 'react';
import { Filter, Package, Plus, Search, ShoppingCart, Sparkles } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api, { extractError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

export default function CatalogPage() {
  const { setCartCount } = useAuth();
  const toast = useToast();

  const [medicines, setMedicines] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const [quantities, setQuantities] = useState({});

  const [filters, setFilters] = useState({
    search: '',
    company_id: '',
    category_id: '',
    sort: 'name_asc',
    in_stock_only: true,
  });

  useEffect(() => {
    api.get('/catalog/meta').then(({ data }) => {
      setCompanies(data.companies || []);
      setCategories(data.categories || []);
    });
  }, []);

  const fetchMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        ...filters,
        in_stock_only: filters.in_stock_only ? 1 : 0,
        per_page: 40,
      };
      const { data } = await api.get('/catalog/medicines', { params });
      setMedicines(data.data || []);
    } catch (err) {
      toast.error(extractError(err, 'Failed to load catalog'));
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    const timer = setTimeout(fetchMedicines, 220);
    return () => clearTimeout(timer);
  }, [fetchMedicines]);

  const getQty = (med) => quantities[med.id] ?? med.min_order_qty ?? 1;

  const handleAddToCart = async (med) => {
    setAddingId(med.id);
    try {
      const { data } = await api.post('/buyer/cart/items', {
        medicine_id: med.id,
        quantity: getQty(med),
      });
      setCartCount(data.cart?.summary?.total_qty || 0);
      setAddedId(med.id);
      setTimeout(() => setAddedId((prev) => (prev === med.id ? null : prev)), 1500);
      toast.success(`${med.name} added to unified cart!`);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setAddingId(null);
    }
  };

  return (
    <AppShell
      title="Universal Medicine Catalog"
      subtitle="Order medicines from multiple pharmaceutical companies in one unified SS Pharma cart"
    >
      {/* Multi-Tier Filtering Bar */}
      <div className="card mb-6 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="input pl-9"
              placeholder="Search medicine, composition, salt, HSN..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
          </div>
          <div className="md:col-span-3">
            <select
              className="input"
              value={filters.company_id}
              onChange={(e) => setFilters((f) => ({ ...f, company_id: e.target.value }))}
            >
              <option value="">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              className="input"
              value={filters.category_id}
              onChange={(e) => setFilters((f) => ({ ...f, category_id: e.target.value }))}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              className="input"
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
            >
              <option value="name_asc">Name A–Z</option>
              <option value="price_asc">PTR: Low to High</option>
              <option value="price_desc">PTR: High to Low</option>
              <option value="margin_desc">Highest Margin</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <div className="flex items-center gap-3 text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-[#2a6661]">
              <Filter className="h-3.5 w-3.5" />
              {medicines.length} medicines found
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={filters.in_stock_only}
                onChange={(e) => setFilters((f) => ({ ...f, in_stock_only: e.target.checked }))}
                className="rounded border-slate-300 text-[#2a6661] focus:ring-[#2a6661]"
              />
              In stock only
            </label>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 font-semibold text-[#2a6661]">
            <Sparkles className="h-3 w-3" />
            Single consolidated bill under SS Pharma
          </span>
        </div>
      </div>

      {/* Medicine Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="card h-64 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : medicines.length === 0 ? (
        <div className="card p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-700">No medicines match your filters</h3>
          <p className="mt-1 text-sm text-slate-500">Try clearing your search or selecting another category.</p>
          <button
            onClick={() => setFilters({ search: '', company_id: '', category_id: '', sort: 'name_asc', in_stock_only: false })}
            className="btn-secondary mt-4 text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {medicines.map((med) => (
            <div
              key={med.id}
              className="card group flex flex-col justify-between p-4 transition hover:border-[#2a6661]/40 hover:shadow-card-hover"
            >
              <div>
                {med.image_url && (
                  <div className="mb-3 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                    <img src={med.image_url} alt={med.name} className="h-32 w-full object-cover" />
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                    {med.company?.name}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {med.margin_pct}% Margin
                  </span>
                </div>

                <h3 className="mt-2.5 text-sm font-bold leading-snug text-[#0e2030]">
                  {med.name}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                  {med.composition || med.category?.name}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-y-1.5 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
                  <div><span className="text-slate-400">Pack:</span> <strong>{med.pack_size}</strong></div>
                  <div className="text-right"><span className="text-slate-400">GST:</span> <strong>{med.gst_rate}%</strong></div>
                  <div><span className="text-slate-400">Batch:</span> <span className="font-mono">{med.batch_number}</span></div>
                  <div className="text-right"><span className="text-slate-400">Exp:</span> {formatDate(med.expiry_date)}</div>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="flex items-baseline justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      PTR Rate ({getQty(med)} × {formatINR(med.ptr)})
                    </div>
                    <div className="text-lg font-extrabold text-[#0e2030]">
                      {formatINR(med.ptr * getQty(med))}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400 line-through">MRP {formatINR(med.mrp)}</div>
                    <div className={`text-[11px] font-semibold ${med.stock_qty > 25 ? 'text-emerald-600' : med.stock_qty > 0 ? 'text-amber-600' : 'text-rose-600'}`}>
                      {med.stock_qty > 0 ? `${med.stock_qty} in stock` : 'Out of stock'}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="number"
                    min={med.min_order_qty || 1}
                    max={med.stock_qty || 1}
                    value={getQty(med)}
                    onChange={(e) =>
                      setQuantities((q) => ({
                        ...q,
                        [med.id]: Math.max(1, parseInt(e.target.value, 10) || 1),
                      }))
                    }
                    className="w-20 rounded-lg border border-slate-300 px-2.5 py-2 text-center text-xs font-semibold focus:border-[#2a6661] focus:outline-none"
                    title={`MOQ: ${med.min_order_qty}`}
                  />
                  <button
                    disabled={!med.in_stock || addingId === med.id}
                    onClick={() => handleAddToCart(med)}
                    className="btn-accent flex-1 py-2 text-xs"
                  >
                    {addingId === med.id ? (
                      'Adding...'
                    ) : addedId === med.id ? (
                      '✓ Added'
                    ) : (
                      <>
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add
                        <Plus className="h-3 w-3" />
                      </>
                    )}
                  </button>
                </div>
                {med.min_order_qty > 1 && (
                  <p className="mt-1 text-[10px] text-slate-400">Min. Order Qty: {med.min_order_qty} units</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
