import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Pill, ShieldCheck, Store, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractError } from '../../api/client';

const DEMO_ACCOUNTS = [
  {
    role: 'Buyer (Retailer)',
    name: 'Sushant Mishra · Gupta Medical Store',
    email: 'sushantmishra@gmail.com',
    password: 'Sushant@1234',
    icon: Store,
    accent: 'border-sky-200 bg-sky-50/70 hover:bg-sky-50 text-sky-900',
  },
  {
    role: 'Seller (Distributor)',
    name: 'Abhishek Anand · Apex Medico Distributors',
    email: 'abhishekanand@gmail.com',
    password: 'Abhishek@1234',
    icon: Truck,
    accent: 'border-teal-200 bg-teal-50/70 hover:bg-teal-50 text-teal-900',
  },
  {
    role: 'SS Pharma Admin',
    name: 'Abhishek Anand · Central Control Hub',
    email: 'admin.abhishekanand@gmail.com',
    password: 'Abhishek@1234',
    icon: Building2,
    accent: 'border-slate-300 bg-slate-100/80 hover:bg-slate-100 text-[#0e2030]',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('sushantmishra@gmail.com');
  const [password, setPassword] = useState('Sushant@1234');
  const [submitting, setSubmitting] = useState(false);

  const routeForRole = (role) => {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'seller') return '/seller/dashboard';
    return '/buyer/catalog';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.business_name || user.name}!`);
      navigate(routeForRole(user.role));
    } catch (err) {
      toast.error(extractError(err, 'Login failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
  };

  return (
    <div className="min-h-screen bg-[#f6f8fa] lg:grid lg:grid-cols-12">
      {/* Left Architectural Blueprint Brand Panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-[#0e2030] p-8 text-white lg:col-span-5 lg:p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2a6661] shadow-lg">
              <Pill className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="text-xl font-extrabold tracking-tight">SS Pharma</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-300">
                B2B Ordering Platform
              </div>
            </div>
          </div>

          <h2 className="mt-10 text-3xl font-extrabold leading-tight tracking-tight lg:text-4xl">
            Unified B2B ordering.
            <span className="block text-teal-300">Automated routing.</span>
            Single GST billing.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            A managed tripartite pharmaceutical ecosystem connecting retailers, semi-wholesalers,
            and independent distributors — consolidated under one trusted SS Pharma invoice.
          </p>

          <div className="mt-8 space-y-3">
            {[
              'Multi-vendor unified cart with instant company-wise backend routing',
              'Strict distributor inventory isolation & autonomous dispatch portal',
              'GST-ready consolidated invoicing exclusively under SS Pharma',
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5 text-sm text-slate-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-10 border-t border-white/10 pt-5 text-xs text-slate-400">
          Powered by Laravel REST API · React · MySQL (`medical-application`)
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold text-[#0e2030]">Sign in to your portal</h1>
            <p className="mt-1 text-sm text-slate-500">
              Access your Buyer, Distributor, or SS Pharma Admin workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="card space-y-4 p-6">
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.in"
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-accent w-full py-3">
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Demo Switcher */}
          <div className="mt-6">
            <div className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Quick Demo Credentials
            </div>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillDemo(acc)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${acc.accent}`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <div>
                        <div className="text-xs font-bold">{acc.role}</div>
                        <div className="text-[11px] opacity-80">{acc.name} · {acc.email}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold">Fill</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            New retailer or distributor?{' '}
            <Link to="/register" className="font-semibold text-[#2a6661] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
