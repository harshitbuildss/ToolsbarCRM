import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import { LoginPage, RegisterPage } from './pages/AuthPages';
import Storefront from './pages/Storefront';
import ClientPortal from './pages/ClientPortal';
import BuyButtonPage from './pages/BuyButtonPage';
import ProtectedPageView from './pages/ProtectedPageView';
import MembersDashboard from './pages/MembersDashboard';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminCrmPipeline from './pages/admin/AdminCrmPipeline';
import AdminProducts from './pages/admin/AdminProducts';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminResources from './pages/admin/AdminResources';
import AdminOrders from './pages/admin/AdminOrders';
import AdminTickets from './pages/admin/AdminTickets';
import AdminAffiliates from './pages/admin/AdminAffiliates';
import AdminSettings from './pages/admin/AdminSettings';
import AdminLogs from './pages/admin/AdminLogs';
import AdminBuyButtons from './pages/admin/AdminBuyButtons';
import AdminIntegrations from './pages/admin/AdminIntegrations';
import AdminAdmins from './pages/admin/AdminAdmins';
import AdminUpdatePanel from './pages/admin/AdminUpdatePanel';
import AdminExtensionHub from './pages/admin/AdminExtensionHub';

const ProtectedRoute = ({ children }) => {
  const { isSignedIn, loading } = useAuth();
  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>Authenticating...</div>;
  if (!isSignedIn) return <Navigate to="/login" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { isSignedIn, isAdmin, loading } = useAuth();
  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>Loading CMS...</div>;
  if (!isSignedIn) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/portal" replace />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <Routes>
          {/* Public Storefront, BuyNow Checkout & Clerk Auth */}
          <Route path="/" element={<Navigate to="/store" replace />} />
          <Route path="/store" element={<Storefront />} />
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
    </AuthProvider>
  );
}
