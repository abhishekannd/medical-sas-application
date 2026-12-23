import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GitBranch, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api, { extractError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';

export default function CartPage() {
  const { user, setCartCount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [cart, setCart] = useState({ items: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [shippingAddress, setShippingAddress] = useState(
    [user?.address, user?.city, user?.state, user?.pincode].filter(Boolean).join(', ')
  );
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/buyer/cart');
      setCart(data);
      setCartCount(data.summary?.total_qty || 0);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [setCartCount, toast]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const updateQty = async (itemId, qty) => {
    try {
      const { data } = await api.put(`/buyer/cart/items/${itemId}`, { quantity: qty });
      setCart(data.cart);
      setCartCount(data.cart?.summary?.total_qty || 0);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const removeItem = async (itemId) => {
    try {
      const { data } = await api.delete(`/buyer/cart/items/${itemId}`);
      setCart(data.cart);
      setCartCount(data.cart?.summary?.total_qty || 0);
      toast.info('Item removed from cart');
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      const { data } = await api.post('/buyer/checkout', {
        shipping_address: shippingAddress,
        notes,
        payment_method: paymentMethod,
      });
      setCartCount(0);
      toast.success(data.message);
      navigate('/buyer/orders');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setCheckingOut(false);
    }
  };

  const items = cart.items || [];
  const summary = cart.summary || {};

  return (
    <AppShell
      title="Unified Multi-Vendor Cart"
      subtitle="Mix medicines from multiple companies into one order — routed automatically and billed solely by SS Pharma"
    >
      {loading ? (
        <div className="card h-64 animate-pulse bg-slate-100" />
      ) : items.length === 0 ? (
        <div className="card p-14 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-lg font-bold text-[#0e2030]">Your unified cart is empty</h3>
          <p className="mt-1 text-sm text-slate-500">
            Browse the universal medicine catalog to add products across companies.
          </p>
          <Link to="/buyer/catalog" className="btn-accent mt-5">
            Browse Medicines
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Line Items */}
          <div className="space-y-3 lg:col-span-8">
            <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs text-teal-900">
              <div className="flex items-center gap-2 font-medium">
                <GitBranch className="h-4 w-4 shrink-0 text-[#2a6661]" />
                <span>
                  Contains <strong>{items.length} product(s)</strong> across{' '}
                  <strong>{summary.company_count} company/companies</strong>. On checkout, SS Pharma
                  automatically routes line items for fulfillment and generates one consolidated bill.
                </span>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Medicine</th>
                      <th className="px-4 py-3 text-right">PTR</th>
                      <th className="px-4 py-3 text-center">Qty</th>
                      <th className="px-4 py-3 text-right">GST</th>
                      <th className="px-4 py-3 text-right">Line Total</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[#0e2030]">{item.name}</div>
                          <div className="text-xs text-slate-500">
                            {item.company_name} · {item.pack_size} · Batch {item.batch_number}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-slate-700">
                          {formatINR(item.ptr)}
                        </td>
                        <td className="px-4 py-3.5">
                          <input
                            type="number"
                            min={item.min_order_qty || 1}
                            max={item.stock_qty}
                            defaultValue={item.quantity}
                            key={`${item.id}-${item.quantity}`}
                            onBlur={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (val && val !== item.quantity) updateQty(item.id, val);
                            }}
                            className="mx-auto block w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-xs font-bold focus:border-[#2a6661] focus:outline-none"
                          />
                          <div className="mt-1 text-center text-[10px] text-slate-400">
                            MOQ {item.min_order_qty} · Max {item.stock_qty}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs text-slate-600">
                          <div>{formatINR(item.tax_amount)}</div>
                          <div className="text-[10px] text-slate-400">{item.gst_rate}%</div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-[#0e2030]">
                          {formatINR(item.line_total)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={() => removeItem(item.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Checkout Summary */}
          <div className="space-y-4 lg:col-span-4">
            <div className="card p-5">
              <h3 className="text-base font-bold text-[#0e2030]">Order Summary</h3>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Total Units</span>
                  <span className="font-semibold">{summary.total_qty}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Subtotal</span>
                  <span className="font-medium">{formatINR(summary.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Estimated GST</span>
                  <span className="font-medium">{formatINR(summary.tax_amount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-[#0e2030]">
                  <span>Grand Total</span>
                  <span>{formatINR(summary.grand_total)}</span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <label className="label">Delivery Address</label>
                  <textarea
                    rows={2}
                    className="input"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Payment Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['COD', 'Cash on Delivery (COD)'],
                      ['UPI', 'UPI on Invoice'],
                      ['NEFT/RTGS', 'NEFT / RTGS'],
                      ['CREDIT', '15-Day B2B Credit'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPaymentMethod(val)}
                        className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                          paymentMethod === val
                            ? 'border-[#2a6661] bg-teal-50 text-[#0e2030] ring-1 ring-[#2a6661]'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Order Notes (Optional)</label>
                  <input
                    className="input"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Urgent requirement, preferred timing..."
                  />
                </div>
              </div>

              <button
                onClick={handleCheckout}
                disabled={checkingOut}
                className="btn-accent mt-5 w-full py-3"
              >
                {checkingOut ? 'Placing & Routing Order...' : 'Place Unified Order'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#2a6661]" />
                Final GST tax invoice will be generated exclusively under <strong>SS Pharma</strong>.
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
