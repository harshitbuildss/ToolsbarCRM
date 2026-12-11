import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import { useAuth } from '../context/AuthContext';
import { getStorefrontHref, isCrmHost } from '../utils/domains';
import {
  LayoutGrid, Users, Package, Shield, Ticket, Settings,
  Search, ChevronDown, ChevronRight, CreditCard, Share2,
  FolderLock, Sparkles, ExternalLink, LogOut, Database,
  LifeBuoy, Store, Activity, Tag, Layers, Rocket, Code2, MousePointerClick, ShieldAlert, Menu, X
} from 'lucide-react';

export default function AdminLayout({ title = 'Overview', breadcrumb = 'Dashboard / Overview', openTicketsCount = 0, children }) {
  const { user, isClerkEnabled, isSuperAdmin, logout, dbError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [openGroups, setOpenGroups] = useState({
    dashboard: true,
    users: true,
    products: true,
    protect: false,
    ops: true
  });
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleGroup = (key) => setOpenGroups(p => ({ ...p, [key]: !p[key] }));
  const isActive = (path) => location.pathname === path;

  const quickLinks = [
    { label: 'Dashboard Overview', path: '/admin', icon: LayoutGrid },
    { label: 'Users & CRM Directory', path: '/admin/users', icon: Users },
    { label: 'CRM Sales Pipeline', path: '/admin/crm', icon: Layers },
    { label: 'Products & Bundles', path: '/admin/products', icon: Package },
    { label: 'BuyNow Buttons', path: '/admin/buy-buttons', icon: MousePointerClick },
    { label: 'Orders & Invoices', path: '/admin/orders', icon: CreditCard },
    { label: 'Coupons & Discounts', path: '/admin/coupons', icon: Tag },
    { label: 'Protect Content & Pages', path: '/admin/resources', icon: FolderLock },
    { label: 'Cookies Update Panel', path: '/admin/update-panel', icon: Sparkles },
    { label: 'Chrome Extension Hub', path: '/admin/extension', icon: Rocket },
    { label: 'Members Tool Dashboard', path: '/members-dashboard', icon: Store },
    { label: 'SaaS API & Integrations', path: '/admin/integrations', icon: Code2 },
    ...(isSuperAdmin ? [{ label: 'SuperAdmin Controls', path: '/admin/admins', icon: ShieldAlert }] : []),
    { label: 'Affiliate Program', path: '/admin/affiliates', icon: Share2 },
    { label: 'Helpdesk Tickets', path: '/admin/tickets', icon: Ticket },
    { label: 'Site Configuration', path: '/admin/settings', icon: Settings },
    { label: 'System Audit Logs', path: '/admin/logs', icon: Activity },
    { label: 'Members Dashboard', path: '/members-dashboard', icon: Store }
  ].filter(i => i.label.toLowerCase().includes(cmdQuery.toLowerCase()));

  return (
    <div className="saas-shell">
      {/* 1. Far-left Slim Icon Rail */}
      <aside className="icon-rail">
        <Link to="/admin" className="rail-btn active" title="Toolsbar Admin CMS">
          <Sparkles size={18} />
        </Link>
        <div style={{ width: '24px', height: '1px', background: '#e5e7eb', margin: '4px 0' }} />
        <Link to="/admin" className={`rail-btn ${isActive('/admin') ? 'active' : ''}`} title="Dashboard">
          <LayoutGrid size={18} />
        </Link>
        <Link to="/admin/users" className={`rail-btn ${isActive('/admin/users') ? 'active' : ''}`} title="Users & CRM">
          <Users size={18} />
        </Link>
        <Link to="/admin/resources" className={`rail-btn ${isActive('/admin/resources') ? 'active' : ''}`} title="Protect Content">
          <FolderLock size={18} />
        </Link>
        <Link to="/admin/tickets" className={`rail-btn ${isActive('/admin/tickets') ? 'active' : ''}`} title="Helpdesk">
          <LifeBuoy size={18} />
        </Link>
        <Link to="/members-dashboard" className="rail-btn" title="Switch to Members Dashboard">
          <Store size={18} />
        </Link>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Link to="/admin/settings" className={`rail-btn ${isActive('/admin/settings') ? 'active' : ''}`} title="Configuration">
            <Settings size={18} />
          </Link>
          <button onClick={logout} className="rail-btn" title="Sign Out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* 2. Deep Midnight-Violet Sidebar (Cloud Dock style) */}
      <aside className="dark-sidebar">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', padding: '0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '8px',
              background: 'linear-gradient(135deg, #7c3aed, #6366f1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '14px'
            }}>T</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: '#fff', lineHeight: 1.1 }}>Toolsbar</div>
              <div style={{ fontSize: '10.5px', color: '#9ca3af' }}>aMember Pro + CRM</div>
            </div>
          </div>
          <Link to="/admin/settings" style={{ color: '#9ca3af' }}><Settings size={16} /></Link>
        </div>

        {/* Search Bar Trigger */}
        <button className="sidebar-search" onClick={() => setCmdOpen(true)}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Search size={14} /> Search...
          </span>
          <span className="kbd-badge">⌘ K</span>
        </button>

        {/* Navigation Groups */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {/* Dashboard */}
          <button className={`nav-item ${isActive('/admin') ? 'active' : ''}`} onClick={() => { navigate('/admin'); toggleGroup('dashboard'); }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <LayoutGrid size={16} /> Dashboard
            </span>
            {openGroups.dashboard ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {openGroups.dashboard && (
            <div className="nav-tree">
              <Link to="/admin" className={`nav-subitem ${isActive('/admin') ? 'active' : ''}`}>Overview</Link>
              <Link to="/admin/orders" className={`nav-subitem ${isActive('/admin/orders') ? 'active' : ''}`}>Payments & Invoices</Link>
            </div>
          )}

          {/* Users & CRM */}
          <button className={`nav-item ${isActive('/admin/users') || isActive('/admin/crm') ? 'active' : ''}`} onClick={() => toggleGroup('users')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Users size={16} /> Users & CRM
            </span>
            {openGroups.users ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {openGroups.users && (
            <div className="nav-tree">
              <Link to="/admin/users" className={`nav-subitem ${isActive('/admin/users') ? 'active' : ''}`}>Browse Users</Link>
              <Link to="/admin/crm" className={`nav-subitem ${isActive('/admin/crm') ? 'active' : ''}`}>CRM Pipeline</Link>
            </div>
          )}

          {/* Products, Bundles & BuyNow */}
          <button className={`nav-item ${isActive('/admin/products') || isActive('/admin/coupons') || isActive('/admin/buy-buttons') ? 'active' : ''}`} onClick={() => toggleGroup('products')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Package size={16} /> Products & Store
            </span>
            {openGroups.products ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {openGroups.products && (
            <div className="nav-tree">
              <Link to="/admin/products" className={`nav-subitem ${isActive('/admin/products') ? 'active' : ''}`}>Products & Bundles</Link>
              <Link to="/admin/buy-buttons" className={`nav-subitem ${isActive('/admin/buy-buttons') ? 'active' : ''}`}>BuyNow Buttons</Link>
              <Link to="/admin/coupons" className={`nav-subitem ${isActive('/admin/coupons') ? 'active' : ''}`}>Coupons</Link>
            </div>
          )}

          {/* Protect Content & Pages */}
          <Link to="/admin/resources" className={`nav-item ${isActive('/admin/resources') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <FolderLock size={16} /> Protect Content
            </span>
          </Link>

          {/* Extension, Update Panel & Members Dashboard */}
          <Link to="/admin/update-panel" className={`nav-item ${isActive('/admin/update-panel') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Sparkles size={16} /> Update Panel
            </span>
          </Link>
          <Link to="/admin/cloud-panel" className={`nav-item ${isActive('/admin/cloud-panel') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Rocket size={16} /> Cloud Proxy Panel
            </span>
          </Link>
          <Link to="/admin/extension" className={`nav-item ${isActive('/admin/extension') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Rocket size={16} /> Extension Hub
            </span>
          </Link>
          <Link to="/members-dashboard" className={`nav-item ${isActive('/members-dashboard') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Store size={16} /> Members Dashboard
            </span>
          </Link>

          {/* SaaS API & Integrations */}
          <Link to="/admin/integrations" className={`nav-item ${isActive('/admin/integrations') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Code2 size={16} /> SaaS API & SDK
            </span>
          </Link>

          {/* SuperAdmin Controls */}
          {isSuperAdmin && (
            <Link to="/admin/admins" className={`nav-item ${isActive('/admin/admins') ? 'active' : ''}`}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShieldAlert size={16} /> Admin Controls
              </span>
            </Link>
          )}

          {/* Affiliates */}
          <Link to="/admin/affiliates" className={`nav-item ${isActive('/admin/affiliates') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Share2 size={16} /> Affiliates
            </span>
          </Link>

          {/* Helpdesk */}
          <Link to="/admin/tickets" className={`nav-item ${isActive('/admin/tickets') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Ticket size={16} /> Helpdesk
            </span>
            {openTicketsCount > 0 && (
              <span style={{ background: '#ef4444', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '99px' }}>
                {openTicketsCount}
              </span>
            )}
          </Link>

          {/* Configuration & Utilities */}
          <Link to="/admin/settings" className={`nav-item ${isActive('/admin/settings') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Settings size={16} /> Configuration
            </span>
          </Link>
          <Link to="/admin/logs" className={`nav-item ${isActive('/admin/logs') ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Activity size={16} /> System Logs
            </span>
          </Link>
        </div>

        {/* Bottom Status Card (Cloud Dock style) */}
        <div className="sidebar-promo">
          <div style={{
            width: '40px', height: '40px', borderRadius: '12px', margin: '0 auto 10px',
            background: 'linear-gradient(135deg, #f97316, #ec4899)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff'
          }}>
            <Rocket size={20} />
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginBottom: '4px' }}>
            {dbError ? 'MongoDB Setup Pending' : 'Cluster & Auth Live'}
          </div>
          <div style={{ fontSize: '11.5px', color: '#9ca3af', marginBottom: '12px', lineHeight: 1.4 }}>
            {isClerkEnabled ? 'Clerk Auth Active' : 'Preview Auth Mode'} • MongoDB
          </div>
          <Link to="/members-dashboard" className="btn btn-primary btn-sm" style={{ width: '100%' }}>
            <ExternalLink size={13} /> Open Members Dashboard
          </Link>
        </div>
      </aside>

      {/* 3. Main Light Workspace */}
      <div className="main-workspace">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="mobile-menu-btn" onClick={() => setMobileNavOpen(true)} aria-label="Open Navigation">
              <Menu size={18} />
            </button>
            <div>
              <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500 }}>{breadcrumb}</div>
              <div style={{ fontSize: '17px', fontWeight: 700, color: '#111827' }}>{title}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {!isClerkEnabled && (
              <span className="pill pill-amber hide-mobile">Clerk Keys Pending</span>
            )}
            {isCrmHost() ? (
              <a href={getStorefrontHref('/')} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm hide-mobile">
                <Store size={14} /> ToolsBar.in
              </a>
            ) : (
              <Link to="/" className="btn btn-outline btn-sm hide-mobile">
                <Store size={14} /> Public Storefront
              </Link>
            )}
            {isClerkEnabled ? (
              <UserButton afterSignOutUrl="/login" />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '5px 10px', background: '#f3f4f6', borderRadius: '99px', fontSize: '12.5px', fontWeight: 600 }}>
                <Shield size={14} color="#7c3aed" />
                {user?.name || user?.email || 'Admin'}
              </div>
            )}
          </div>
        </header>

        {dbError && (
          <div style={{ background: '#fef2f2', borderBottom: '1px solid #fecaca', padding: '10px 28px', color: '#b91c1c', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={16} />
            <strong>Database Notice:</strong> {dbError}
          </div>
        )}

        <main className="workspace-body">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileNavOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileNavOpen(false)}>
          <div className="mobile-drawer-panel" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <strong style={{ color: '#fff', fontSize: '16px' }}>Toolsbar CMS</strong>
              <button onClick={() => setMobileNavOpen(false)} style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {quickLinks.map(item => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileNavOpen(false)}
                    className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Icon size={15} /> {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Command Palette Modal (⌘K) */}
      {cmdOpen && (
        <div className="modal-backdrop" onClick={() => setCmdOpen(false)}>
          <div className="saas-card" style={{ width: '100%', maxWidth: '480px', padding: '16px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid #e5e7eb', paddingBottom: '10px', marginBottom: '10px' }}>
              <Search size={16} color="#6b7280" />
              <input
                autoFocus
                placeholder="Jump to module..."
                value={cmdQuery}
                onChange={e => setCmdQuery(e.target.value)}
                style={{ border: 'none', outline: 'none', width: '100%', fontSize: '14px' }}
              />
              <span className="pill pill-gray">ESC</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '300px', overflowY: 'auto' }}>
              {quickLinks.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    onClick={() => { navigate(item.path); setCmdOpen(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px',
                      borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer',
                      textAlign: 'left', fontSize: '13.5px', fontWeight: 500, color: '#111827'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = '#f5f3ff'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <Icon size={15} color="#7c3aed" /> {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
