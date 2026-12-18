import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PageMeta } from './utils/pageMeta';
import { isCrmHost, getStorefrontHref } from './utils/domains';

const LoginPage = lazy(() => import('./pages/AuthPages').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then(m => ({ default: m.RegisterPage })));
const Storefront = lazy(() => import('./pages/Storefront'));
const ToolsDirectoryPage = lazy(() => import('./pages/ToolsDirectoryPage'));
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
const AdminCloudPanel = lazy(() => import('./pages/admin/AdminCloudPanel'));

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

const ExternalRedirect = ({ to }) => {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return <PageLoader />;
};

const AdminRoute = ({ children }) => {
  const { isSignedIn, isAdmin, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!isSignedIn) return <Navigate to="/login" replace />;
  if (!isAdmin) {
    return isCrmHost()
      ? <ExternalRedirect to={getStorefrontHref('/members-dashboard')} />
      : <Navigate to="/members-dashboard" replace />;
  }
  return children;
};

export default function App() {
  const crmOnlyHost = isCrmHost();
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Storefront, BuyNow Checkout & Clerk Auth (toolsbar.in) */}
          <Route
            path="/"
            element={
              crmOnlyHost
                ? <Navigate to="/admin" replace />
                : <PageMeta title="ToolsBar.in — Group Buy SEO & 55+ AI Apps" badge="T" color="#B8FF3B"><Storefront /></PageMeta>
            }
          />
          <Route
            path="/store"
            element={
              crmOnlyHost
                ? <ExternalRedirect to={getStorefrontHref('/')} />
                : <PageMeta title="ToolsBar.in — Storefront" badge="T" color="#B8FF3B"><Storefront /></PageMeta>
            }
          />
          <Route
            path="/tools"
            element={
              crmOnlyHost
                ? <ExternalRedirect to={getStorefrontHref('/tools')} />
                : <PageMeta title="55+ Tools & Bundles — ToolsBar.in" badge="T" color="#B8FF3B"><ToolsDirectoryPage /></PageMeta>
            }
          />
          <Route path="/download-extension" element={<PageMeta title="Download Extension" badge="E" color="#0ea5e9"><ExtensionDownloadPage /></PageMeta>} />
          <Route path="/buy/:buttonId" element={<PageMeta title="Checkout" badge="$" color="#7c3aed"><BuyButtonPage /></PageMeta>} />
          <Route path="/login/*" element={<PageMeta title="Sign In" badge="T" color="#4f46e5"><LoginPage /></PageMeta>} />
          <Route path="/register/*" element={<PageMeta title="Create Account" badge="T" color="#4f46e5"><RegisterPage /></PageMeta>} />

          {/* Client Member Portal, Members Tool Dashboard & Gated Product Pages */}
          <Route path="/portal" element={<ProtectedRoute><PageMeta title="Member Portal" badge="P" color="#6366f1"><ClientPortal /></PageMeta></ProtectedRoute>} />
          <Route path="/members-dashboard" element={<ProtectedRoute><PageMeta title="Members Dashboard" badge="M" color="#7c3aed"><MembersDashboard /></PageMeta></ProtectedRoute>} />
          <Route path="/p/:slug" element={<ProtectedRoute><PageMeta title="Tool Access" badge="A" color="#8b5cf6"><ProtectedPageView /></PageMeta></ProtectedRoute>} />

          {/* Admin CMS + Integrated CRM */}
          <Route path="/admin" element={<AdminRoute><PageMeta title="Admin Dashboard" badge="A" color="#7c3aed"><AdminDashboard /></PageMeta></AdminRoute>} />
          <Route path="/admin/update-panel" element={<AdminRoute><PageMeta title="Update Panel" badge="U" color="#2563eb"><AdminUpdatePanel /></PageMeta></AdminRoute>} />
          <Route path="/admin/cloud-panel" element={<AdminRoute><PageMeta title="Cloud Panel" badge="C" color="#0284c7"><AdminCloudPanel /></PageMeta></AdminRoute>} />
          <Route path="/admin/extension" element={<AdminRoute><PageMeta title="Extension Hub" badge="E" color="#0ea5e9"><AdminExtensionHub /></PageMeta></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><PageMeta title="Users & CRM" badge="C" color="#059669"><AdminUsers /></PageMeta></AdminRoute>} />
          <Route path="/admin/crm" element={<AdminRoute><PageMeta title="CRM Pipeline" badge="L" color="#d97706"><AdminCrmPipeline /></PageMeta></AdminRoute>} />
          <Route path="/admin/products" element={<AdminRoute><PageMeta title="Products & Bundles" badge="B" color="#7c3aed"><AdminProducts /></PageMeta></AdminRoute>} />
          <Route path="/admin/buy-buttons" element={<AdminRoute><PageMeta title="BuyNow Buttons" badge="$" color="#ec4899"><AdminBuyButtons /></PageMeta></AdminRoute>} />
          <Route path="/admin/coupons" element={<AdminRoute><PageMeta title="Coupons" badge="%" color="#f59e0b"><AdminCoupons /></PageMeta></AdminRoute>} />
          <Route path="/admin/resources" element={<AdminRoute><PageMeta title="Protect Content" badge="R" color="#4f46e5"><AdminResources /></PageMeta></AdminRoute>} />
          <Route path="/admin/integrations" element={<AdminRoute><PageMeta title="SaaS API & SDK" badge="K" color="#0f172a"><AdminIntegrations /></PageMeta></AdminRoute>} />
          <Route path="/admin/admins" element={<AdminRoute><PageMeta title="Admin Controls" badge="S" color="#dc2626"><AdminAdmins /></PageMeta></AdminRoute>} />
          <Route path="/admin/orders" element={<AdminRoute><PageMeta title="Payments & Invoices" badge="I" color="#10b981"><AdminOrders /></PageMeta></AdminRoute>} />
          <Route path="/admin/tickets" element={<AdminRoute><PageMeta title="Helpdesk" badge="H" color="#e11d48"><AdminTickets /></PageMeta></AdminRoute>} />
          <Route path="/admin/affiliates" element={<AdminRoute><PageMeta title="Affiliates" badge="F" color="#8b5cf6"><AdminAffiliates /></PageMeta></AdminRoute>} />
          <Route path="/admin/settings" element={<AdminRoute><PageMeta title="Configuration" badge="G" color="#475569"><AdminSettings /></PageMeta></AdminRoute>} />
          <Route path="/admin/logs" element={<AdminRoute><PageMeta title="System Logs" badge="L" color="#334155"><AdminLogs /></PageMeta></AdminRoute>} />

          <Route path="*" element={<Navigate to={crmOnlyHost ? '/admin' : '/'} replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
