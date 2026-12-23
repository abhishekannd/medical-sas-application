import { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Boxes,
  CheckCheck,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PackageCheck,
  Pill,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { formatDateTime } from '../utils/format';

const NAV_BY_ROLE = {
  buyer: [
    { to: '/buyer/catalog', label: 'Medicine Catalog', icon: Pill },
    { to: '/buyer/cart', label: 'Unified Cart', icon: ShoppingCart, badge: 'cart' },
    { to: '/buyer/orders', label: 'My Orders', icon: ClipboardList },
    { to: '/buyer/invoices', label: 'SS Pharma Bills', icon: FileText },
  ],
  seller: [
    { to: '/seller/dashboard', label: 'Seller Dashboard', icon: LayoutDashboard },
    { to: '/seller/inventory', label: 'My Inventory', icon: Boxes },
    { to: '/seller/orders', label: 'Routed Sub-Orders', icon: PackageCheck },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Control Center', icon: LayoutDashboard },
    { to: '/admin/orders', label: 'Order Ops & Routing', icon: ClipboardList },
    { to: '/admin/invoices', label: 'Consolidated Billing', icon: FileText },
    { to: '/admin/inventory', label: 'Stock & Expiry', icon: Boxes },
    { to: '/admin/logistics', label: 'Logistics', icon: Truck },
    { to: '/admin/users', label: 'Users & Approvals', icon: Users },
    { to: '/admin/communications', label: 'Comms Log', icon: MessageSquare },
    { to: '/admin/settings', label: 'SS Pharma Settings', icon: Settings },
  ],
};

export default function AppShell({ children, title, subtitle }) {
  const { user, logout, cartCount, unreadNotifications, setUnreadNotifications } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadNotifications(data.unread_count || 0);
    } catch {
      // Ignore silent poll failure
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    if (notifOpen) {
      loadNotifications();
    }
  }, [notifOpen, loadNotifications]);

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: new Date().toISOString() })));
    setUnreadNotifications(0);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleBadge =
    user?.role === 'admin'
      ? { label: 'SS Pharma Admin', cls: 'bg-[#0e2030] text-white' }
      : user?.role === 'seller'
      ? { label: 'Distributor Portal', cls: 'bg-teal-100 text-teal-800' }
      : { label: 'Buyer Portal', cls: 'bg-sky-100 text-sky-800' };

  return (
    <div className="min-h-screen bg-[#f6f8fa] flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0e2030] text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2a6661] text-white shadow-sm">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">SS Pharma</div>
              <div className="text-[10px] font-medium uppercase tracking-widest text-teal-300">
                B2B Platform
              </div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#2a6661] text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge === 'cart' && cartCount > 0 && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#0e2030]">
                    {cartCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-lg bg-white/5 p-3">
            <div className="truncate text-sm font-semibold text-white">
              {user?.business_name || user?.name}
            </div>
            <div className="truncate text-xs text-slate-400">{user?.email}</div>
            {user?.drug_license_no && (
              <div className="mt-1 truncate text-[10px] text-teal-300">
                DL: {user.drug_license_no}
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-rose-600/20 hover:border-rose-400/30 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-[#0e2030] sm:text-xl">{title}</h1>
              {subtitle && <p className="hidden truncate text-xs text-slate-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className={`hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-flex ${roleBadge.cls}`}>
              {roleBadge.label}
            </span>

            {user?.role === 'buyer' && (
              <button
                onClick={() => navigate('/buyer/cart')}
                className="relative rounded-lg border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-50"
                title="Unified Cart"
              >
                <ShoppingCart className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2a6661] px-1 text-[10px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => setNotifOpen(true)}
              className="relative rounded-lg border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-50"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Notification Slide-over */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setNotifOpen(false)} />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[#0e2030]">Notifications</h2>
                <p className="text-xs text-slate-500">Live updates & alerts</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadNotifications > 0 && (
                  <button
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-[#2a6661] hover:bg-teal-50"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setNotifOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No notifications yet.</div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 transition ${n.read_at ? 'bg-white' : 'bg-teal-50/40'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0e2030]">{n.title}</p>
                      {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2a6661]" />}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.message}</p>
                    <p className="mt-1.5 text-[11px] text-slate-400">{formatDateTime(n.created_at)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
