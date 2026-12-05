import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

const LoginPage = lazy(() => import('./pages/AuthPages').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then(m => ({ default: m.RegisterPage })));
const Storefront = lazy(() => import('./pages/Storefront'));
const ClientPortal = lazy(() => import('./pages/ClientPortal'));
const BuyButtonPage = lazy(() => import('./pages/BuyButtonPage'));
const ProtectedPageView = lazy(() => import('./pages/ProtectedPageView'));
const MembersDashboard = lazy(() => import('./pages/MembersDashboard'));
const ExtensionDownloadPage = lazy(() => import('./pages/ExtensionDownloadPage'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminCrmPipeline = lazy(() => import('./pages/admin/AdminCrmPipeline'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminCoupons = lazy(() => import('./pages/admin/AdminCoupons'));
const AdminResources = lazy(() => import('./pages/admin/AdminResources'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminTickets = lazy(() => import('./pages/admin/AdminTickets'));
const AdminAffiliates = lazy(() => import('./pages/admin/AdminAffiliates'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminLogs = lazy(() => import('./pages/admin/AdminLogs'));
const AdminBuyButtons = lazy(() => import('./pages/admin/AdminBuyButtons'));
const AdminIntegrations = lazy(() => import('./pages/admin/AdminIntegrations'));
const AdminAdmins = lazy(() => import('./pages/admin/AdminAdmins'));
const AdminUpdatePanel = lazy(() => import('./pages/admin/AdminUpdatePanel'));
const AdminExtensionHub = lazy(() => import('./pages/admin/AdminExtensionHub'));

const PageLoader = () => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: '14px' }}>
    Loading...
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { isSignedIn, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!isSignedIn) return <Navigate to="/login" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { isSignedIn, isAdmin, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!isSignedIn) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/members-dashboard" replace />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Storefront, BuyNow Checkout & Clerk Auth */}
          <Route path="/" element={<Navigate to="/store" replace />} />
          <Route path="/store" element={<Storefront />} />
          <Route path="/download-extension" element={<ExtensionDownloadPage />} />
          <Route path="/buy/:buttonId" element={<BuyButtonPage />} />
          <Route path="/login/*" element={<LoginPage />} />
          <Route path="/register/*" element={<RegisterPage />} />

          {/* Client Member Portal, Members Tool Dashboard & Gated Product Pages */}
          <Route path="/portal" element={<ProtectedRoute><ClientPortal /></ProtectedRoute>} />
          <Route path="/members-dashboard" element={<ProtectedRoute><MembersDashboard /></ProtectedRoute>} />
          <Route path="/p/:slug" element={<ProtectedRoute><ProtectedPageView /></ProtectedRoute>} />

          {/* Admin CMS + Integrated CRM */}
          <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/update-panel" element={<AdminRoute><AdminUpdatePanel /></AdminRoute>} />
          <Route path="/admin/extension" element={<AdminRoute><AdminExtensionHub /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
          <Route path="/admin/crm" element={<AdminRoute><AdminCrmPipeline /></AdminRoute>} />
          <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
          <Route path="/admin/buy-buttons" element={<AdminRoute><AdminBuyButtons /></AdminRoute>} />
          <Route path="/admin/coupons" element={<AdminRoute><AdminCoupons /></AdminRoute>} />
          <Route path="/admin/resources" element={<AdminRoute><AdminResources /></AdminRoute>} />
          <Route path="/admin/integrations" element={<AdminRoute><AdminIntegrations /></AdminRoute>} />
          <Route path="/admin/admins" element={<AdminRoute><AdminAdmins /></AdminRoute>} />
          <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
          <Route path="/admin/tickets" element={<AdminRoute><AdminTickets /></AdminRoute>} />
          <Route path="/admin/affiliates" element={<AdminRoute><AdminAffiliates /></AdminRoute>} />
          <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
          <Route path="/admin/logs" element={<AdminRoute><AdminLogs /></AdminRoute>} />

          <Route path="*" element={<Navigate to="/store" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
