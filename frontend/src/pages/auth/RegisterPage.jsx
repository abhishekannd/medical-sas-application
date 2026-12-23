import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pill, Store, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractError } from '../../api/client';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [pendingNotice, setPendingNotice] = useState(false);

  const [form, setForm] = useState({
    role: 'buyer',
    business_type: 'retailer',
    name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: '',
    business_name: '',
    drug_license_no: '',
    gstin: '',
    address: '',
    city: '',
    state: 'Uttar Pradesh',
    pincode: '',
  });

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const switchRole = (role) => {
    setForm((f) => ({
      ...f,
      role,
      business_type: role === 'seller' ? 'distributor' : 'retailer',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await register(form);
      if (res.pending_approval) {
        setPendingNotice(true);
        toast.info('Distributor application submitted for admin approval.');
      } else {
        toast.success('Welcome to SS Pharma! Your buyer account is active.');
        navigate('/buyer/catalog');
      }
    } catch (err) {
      toast.error(extractError(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (pendingNotice) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f8fa] p-6">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-[#2a6661]">
            <Truck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#0e2030]">Application Submitted</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Thank you for registering <strong>{form.business_name}</strong> as a distributor on SS
            Pharma. Our Admin team will verify your Drug License & GST details and activate your
            portal shortly.
          </p>
          <Link to="/login" className="btn-primary mt-6 w-full">
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8fa] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0e2030]">
            <ArrowLeft className="h-4 w-4" />
            Back to Sign In
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2a6661] text-white">
              <Pill className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold text-[#0e2030]">SS Pharma</span>
          </div>
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold text-[#0e2030]">Create B2B Account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose your role in the SS Pharma ecosystem. Drug License is required for compliance.
          </p>

          {/* Role Toggle */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => switchRole('buyer')}
              className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition ${
                form.role === 'buyer'
                  ? 'border-[#2a6661] bg-teal-50/50 text-[#0e2030]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <Store className="h-5 w-5 shrink-0 text-[#2a6661]" />
              <div>
                <div className="text-sm font-bold">Buyer</div>
                <div className="text-[11px] text-slate-500">Retailer / Semi-Wholesaler</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => switchRole('seller')}
              className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition ${
                form.role === 'seller'
                  ? 'border-[#2a6661] bg-teal-50/50 text-[#0e2030]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <Truck className="h-5 w-5 shrink-0 text-[#2a6661]" />
              <div>
                <div className="text-sm font-bold">Seller (Distributor)</div>
                <div className="text-[11px] text-slate-500">Admin approval required</div>
              </div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Contact Person Name</label>
              <input className="input" required value={form.name} onChange={set('name')} placeholder="Full Name" />
            </div>
            <div>
              <label className="label">Firm / Shop Name</label>
              <input className="input" required value={form.business_name} onChange={set('business_name')} placeholder="e.g. Gupta Medical Store" />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" required value={form.email} onChange={set('email')} placeholder="owner@firm.in" />
            </div>
            <div>
              <label className="label">Mobile Number</label>
              <input className="input" required value={form.phone} onChange={set('phone')} placeholder="10-digit number" />
            </div>
            <div>
              <label className="label">Drug License No.</label>
              <input className="input" required value={form.drug_license_no} onChange={set('drug_license_no')} placeholder="DL-UP-20B-XXXXX" />
            </div>
            <div>
              <label className="label">GSTIN (Optional for Composition)</label>
              <input className="input" value={form.gstin} onChange={set('gstin')} placeholder="09AABCS1429B1Z5" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Business Address</label>
              <input className="input" required value={form.address} onChange={set('address')} placeholder="Shop / Warehouse address" />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" required value={form.city} onChange={set('city')} placeholder="Lucknow" />
            </div>
            <div>
              <label className="label">State</label>
              <input className="input" required value={form.state} onChange={set('state')} placeholder="Uttar Pradesh" />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input className="input" required value={form.pincode} onChange={set('pincode')} placeholder="226001" />
            </div>
            {form.role === 'buyer' && (
              <div>
                <label className="label">Buyer Category</label>
                <select className="input" value={form.business_type} onChange={set('business_type')}>
                  <option value="retailer">Retailer / Chemist</option>
                  <option value="semi_wholesaler">Semi-Wholesaler</option>
                </select>
              </div>
            )}
            <div>
              <label className="label">Password</label>
              <input className="input" type="password" minLength={6} required value={form.password} onChange={set('password')} />
            </div>
            <div>
              <label className="label">Confirm Password</label>
              <input className="input" type="password" minLength={6} required value={form.password_confirmation} onChange={set('password_confirmation')} />
            </div>
            <div className="sm:col-span-2 pt-2">
              <button type="submit" disabled={submitting} className="btn-accent w-full py-3">
                {submitting ? 'Creating Account...' : form.role === 'seller' ? 'Submit Distributor Application' : 'Register & Start Ordering'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
