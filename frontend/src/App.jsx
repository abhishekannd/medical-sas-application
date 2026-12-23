import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import CatalogPage from './pages/buyer/CatalogPage';
import CartPage from './pages/buyer/CartPage';
import OrdersPage from './pages/buyer/OrdersPage';
import InvoicesPage from './pages/buyer/InvoicesPage';

import SellerDashboard from './pages/seller/SellerDashboard';
import SellerInventory from './pages/seller/SellerInventory';
import SellerOrders from './pages/seller/SellerOrders';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminOrders from './pages/admin/AdminOrders';
import AdminInvoices from './pages/admin/AdminInvoices';
import AdminInventory from './pages/admin/AdminInventory';
import AdminLogistics from './pages/admin/AdminLogistics';
import AdminUsers from './pages/admin/AdminUsers';
import AdminCommunications from './pages/admin/AdminCommunications';
import AdminSettings from './pages/admin/AdminSettings';

function defaultHomeFor(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'seller') return '/seller/dashboard';
  return '/buyer/catalog';
}

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f8fa]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#2a6661]" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={defaultHomeFor(user.role)} replace />;
  }
  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={defaultHomeFor(user.role)} replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Buyer Portal */}
            <Route path="/buyer/catalog" element={<ProtectedRoute allowedRoles={['buyer']}><CatalogPage /></ProtectedRoute>} />
            <Route path="/buyer/cart" element={<ProtectedRoute allowedRoles={['buyer']}><CartPage /></ProtectedRoute>} />
            <Route path="/buyer/orders" element={<ProtectedRoute allowedRoles={['buyer']}><OrdersPage /></ProtectedRoute>} />
            <Route path="/buyer/invoices" element={<ProtectedRoute allowedRoles={['buyer']}><InvoicesPage /></ProtectedRoute>} />

            {/* Seller (Distributor) Portal */}
            <Route path="/seller/dashboard" element={<ProtectedRoute allowedRoles={['seller']}><SellerDashboard /></ProtectedRoute>} />
            <Route path="/seller/inventory" element={<ProtectedRoute allowedRoles={['seller']}><SellerInventory /></ProtectedRoute>} />
            <Route path="/seller/orders" element={<ProtectedRoute allowedRoles={['seller']}><SellerOrders /></ProtectedRoute>} />

            {/* SS Pharma Admin Portal */}
            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/orders" element={<ProtectedRoute allowedRoles={['admin']}><AdminOrders /></ProtectedRoute>} />
            <Route path="/admin/invoices" element={<ProtectedRoute allowedRoles={['admin']}><AdminInvoices /></ProtectedRoute>} />
            <Route path="/admin/inventory" element={<ProtectedRoute allowedRoles={['admin']}><AdminInventory /></ProtectedRoute>} />
            <Route path="/admin/logistics" element={<ProtectedRoute allowedRoles={['admin']}><AdminLogistics /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsers /></ProtectedRoute>} />
            <Route path="/admin/communications" element={<ProtectedRoute allowedRoles={['admin']}><AdminCommunications /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']}><AdminSettings /></ProtectedRoute>} />

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
