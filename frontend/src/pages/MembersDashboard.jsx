import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserButton, useAuth as useClerkAuth } from '@clerk/react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Search, Sparkles, ShieldCheck, ExternalLink, Lock,
  CheckCircle2, Menu, X, LayoutGrid, KeyRound, CreditCard, LogOut
} from 'lucide-react';

export default function MembersDashboard() {
  const { user, isAdmin, isClerkEnabled, logout } = useAuth();
  const clerkAuth = isClerkEnabled ? useClerkAuth() : null;

  const [tools, setTools] = useState(() => {
    try {
      const c = sessionStorage.getItem('toolsbar_member_tools_cache');
      return c ? JSON.parse(c).tools || [] : [];
    } catch { return []; }
  });
  const [stats, setStats] = useState(() => {
    try {
      const c = sessionStorage.getItem('toolsbar_member_tools_cache');
      return c ? JSON.parse(c).stats || { activeSubscriptions: 0, unlockedTools: 0, totalTools: 0 } : { activeSubscriptions: 0, unlockedTools: 0, totalTools: 0 };
    } catch { return { activeSubscriptions: 0, unlockedTools: 0, totalTools: 0 }; }
  });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [extActive, setExtActive] = useState(false);
  const [authToken, setAuthToken] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(() => !sessionStorage.getItem('toolsbar_member_tools_cache'));

  useEffect(() => {
    const check = () => {
      const active =
        document.body.getAttribute('toolsbar') === 'active' ||
        document.documentElement.getAttribute('data-toolsbar-extension') === 'active';
      if (active) setExtActive(true);
      return active;
    };
    if (check()) return;
    const onReady = () => setExtActive(true);
    window.addEventListener('toolsbar:active', onReady);
    const checkExt = setInterval(() => {
      if (check()) clearInterval(checkExt);
    }, 250);
    return () => {
      clearInterval(checkExt);
      window.removeEventListener('toolsbar:active', onReady);
    };
  }, []);

  useEffect(() => {
    let lastVersion = '';
    const fetchTools = async (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      try {
        if (clerkAuth?.getToken) {
          const t = await clerkAuth.getToken();
          if (t) setAuthToken(t);
        } else {
          setAuthToken(localStorage.getItem('toolsbar_token') || '');
        }
        const [res, verRes] = await Promise.all([
          api.get('/client/member-tools'),
          api.get('/client/sync-version').catch(() => ({ data: { version: '' } }))
        ]);
        const nextTools = res.data.tools || [];
        const nextStats = res.data.stats || { activeSubscriptions: 0, unlockedTools: 0, totalTools: 0 };
        setTools(nextTools);
        setStats(nextStats);
        try {
          sessionStorage.setItem('toolsbar_member_tools_cache', JSON.stringify({ tools: nextTools, stats: nextStats }));
        } catch {}
        // Prefetch unlocked CRM Product Pages so clicking ACCESS NOW opens instantaneously
        nextTools.forEach(t => {
          if (t.unlocked && t.source === 'CRM_PAGE' && t.slug) {
            api.get(`/client/pages/${t.slug}`)
              .then(pRes => {
                try { sessionStorage.setItem(`toolsbar_page_${t.slug}`, JSON.stringify(pRes.data.resource)); } catch {}
              })
              .catch(() => {});
          }
        });
        if (verRes.data?.version) lastVersion = verRes.data.version;
      } finally {
        if (showSpinner) setLoading(false);
      }
    };
    fetchTools(!sessionStorage.getItem('toolsbar_member_tools_cache'));

    const checkSync = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await api.get('/client/sync-version');
        const nextVer = res.data?.version || '';
        if (nextVer && lastVersion && nextVer !== lastVersion) {
          lastVersion = nextVer;
          fetchTools(false);
        } else if (nextVer && !lastVersion) {
          lastVersion = nextVer;
        }
      } catch {}
    };

    const timer = setInterval(checkSync, 30000);
    window.addEventListener('focus', checkSync);
    let bc = null;
    try {
      bc = new BroadcastChannel('toolsbar_sync');
      bc.onmessage = () => fetchTools(false);
    } catch {}

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkSync);
      if (bc) bc.close();
    };
  }, []);

  const dynamicCategories = Array.from(new Set(tools.map(t => t.category).filter(Boolean)));
  const categories = ['ALL', ...Array.from(new Set(['AI', 'SEO', 'Design', 'Video', ...dynamicCategories]))];
  const filtered = tools.filter(t => {
    if (category !== 'ALL' && t.category !== category) return false;
    if (search && !t.displayName.toLowerCase().includes(search.toLowerCase()) && !t.productName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{ minHeight: '100vh', background: '#070709', color: '#f4f4f5', display: 'flex' }}>
      {/* Dark SaaS Sidebar */}
      <aside className="dark-sidebar" style={{ background: '#0c0c0f', borderRight: '1px solid #1f1f26' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '22px', padding: '0 4px' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>T</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '15px', color: '#fff' }}>ToolsBar</div>
            <div style={{ fontSize: '11px', color: '#a1a1aa' }}>Members Dashboard</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <Link to="/members-dashboard" className="nav-item active"><span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><LayoutGrid size={16} /> Tools Hub</span></Link>
          <Link to="/portal" className="nav-item"><span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><KeyRound size={16} /> Vault & Support</span></Link>
          <Link to="/store" className="nav-item"><span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><CreditCard size={16} /> Upgrade Plan</span></Link>
          {isAdmin && (
            <>
              <div style={{ height: '1px', background: '#1f1f26', margin: '8px 0' }} />
              <Link to="/admin" className="nav-item"><span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><ShieldCheck size={16} /> Admin CRM</span></Link>
              <Link to="/admin/update-panel" className="nav-item"><span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Sparkles size={16} /> Update Panel</span></Link>
            </>
          )}
        </div>

        <div className="sidebar-promo">
          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#fff', marginBottom: '4px' }}>
            {extActive ? 'Extension Connected' : 'Extension Not Detected'}
          </div>
          <div style={{ fontSize: '11px', color: '#a1a1aa' }}>
            {extActive ? '1-click tool access is ready.' : 'Load unpacked ToolsBar extension in Chrome.'}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ height: '62px', borderBottom: '1px solid #1f1f26', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#09090c' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button className="mobile-menu-btn" style={{ background: '#18181f', borderColor: '#27272a', color: '#fff' }} onClick={() => setMobileOpen(true)}>
              <Menu size={18} />
            </button>
            <div style={{ fontWeight: 700, fontSize: '15px' }}>ToolsBar Member Workspace</div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAdmin && <Link to="/admin/update-panel" className="btn btn-primary btn-sm hide-mobile">Update Panel</Link>}
            {isClerkEnabled ? <UserButton /> : (
              <button onClick={logout} className="btn btn-outline btn-sm"><LogOut size={14} /></button>
            )}
          </div>
        </header>

        <main style={{ padding: '24px', maxWidth: '1320px', width: '100%', margin: '0 auto' }}>
          {/* Extension Notice if missing */}
          {!extActive && (
            <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '12px', padding: '14px 18px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ fontSize: '13px', color: '#fcd34d' }}>
                <strong>ToolsBar Chrome Extension not detected.</strong> Enable Developer Mode in <code>chrome://extensions</code> and Load Unpacked <code>toolsbar-cms/extension</code> for 1-click session launch.
              </div>
              {isAdmin && <Link to="/admin/extension" className="btn btn-sm btn-primary">Extension Setup</Link>}
            </div>
          )}

          {/* Stat Cards */}
          <div className="grid-cards-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', marginBottom: '24px' }}>
            <div style={{ background: '#111116', border: '1px solid #1f1f26', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Active Subscriptions</div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '4px' }}>{stats.activeSubscriptions}</div>
            </div>
            <div style={{ background: '#111116', border: '1px solid #1f1f26', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Unlocked Tools</div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: '#34d399', marginTop: '4px' }}>{stats.unlockedTools} / {stats.totalTools}</div>
            </div>
            <div style={{ background: '#111116', border: '1px solid #1f1f26', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Extension Status</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: extActive ? '#34d399' : '#fbbf24', marginTop: '10px' }}>
                {extActive ? '● Connected' : '○ Not Detected'}
              </div>
            </div>
            <div style={{ background: '#111116', border: '1px solid #1f1f26', borderRadius: '14px', padding: '18px' }}>
              <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Account Health</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#818cf8', marginTop: '10px' }}>{user?.status || 'ACTIVE'}</div>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {categories.map(c => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className="btn btn-sm"
                  style={{
                    background: category === c ? '#6366f1' : '#141419',
                    color: '#fff',
                    borderColor: '#27272a'
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
            <div style={{ position: 'relative', width: '260px', maxWidth: '100%' }}>
              <Search size={14} color="#71717a" style={{ position: 'absolute', left: '12px', top: '11px' }} />
              <input
                placeholder="Search tools..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', background: '#141419', border: '1px solid #27272a', color: '#fff', outline: 'none' }}
              />
            </div>
          </div>

          {/* Your Tools Grid (Medium-Small Cards) */}
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#a1a1aa' }}>Loading tools...</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: '14px' }}>
              {filtered.map(t => (
                <div key={t._id} style={{ background: '#111116', border: '1px solid #1f1f26', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '6px' }}>
                      <span className="pill pill-purple" style={{ fontSize: '10px' }}>{t.category}</span>
                      {t.unlocked ? (
                        <span className="pill pill-green" style={{ fontSize: '10px' }}><CheckCircle2 size={10} /> UNLOCKED</span>
                      ) : (
                        <span className="pill pill-rose" style={{ fontSize: '10px' }}><Lock size={10} /> LOCKED</span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '2px', lineHeight: 1.3 }}>{t.displayName}</h3>
                    <div style={{ fontSize: '11.5px', color: '#71717a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.slug ? `/p/${t.slug}` : t.productName}
                    </div>
                  </div>

                  {t.unlocked ? (
                    t.source === 'CLOUD_TOOL' ? (
                      <button
                        onClick={async () => {
                          try {
                            const res = await api.post(`/cloud/client/launch/${t.slug}`);
                            const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
                            const url = isLocal
                              ? (res.data.localLaunchUrl || res.data.launchUrl)
                              : (res.data.launchUrl || res.data.localLaunchUrl);
                            if (url) window.open(url, '_blank', 'noopener,noreferrer');
                          } catch (err) {
                            alert(err.response?.data?.error || 'Failed to launch cloud tool.');
                          }
                        }}
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%', background: 'linear-gradient(135deg, #0284c7, #6366f1)' }}
                      >
                        <ExternalLink size={13} /> LAUNCH CLOUD
                      </button>
                    ) : t.source === 'CRM_PAGE' && t.accessUrl ? (
                      <Link
                        to={t.accessUrl}
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%' }}
                      >
                        <ExternalLink size={13} /> ACCESS NOW
                      </Link>
                    ) : (
                      <button
                        className="btn btn-primary btn-sm access_btn"
                        data-productname={t.productName}
                        data-db="gbs"
                        data-token={authToken}
                        style={{ width: '100%' }}
                      >
                        <ExternalLink size={13} /> ACCESS NOW
                      </button>
                    )
                  ) : (
                    <Link to="/store" className="btn btn-outline btn-sm" style={{ width: '100%', background: '#18181f', borderColor: '#27272a', color: '#e4e4e7' }}>
                      Upgrade to Unlock
                    </Link>
                  )}
                </div>
              ))}
              {filtered.length === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: '#71717a', background: '#111116', borderRadius: '14px', border: '1px solid #1f1f26' }}>
                  No tools configured yet. Admins can add tools in the Cookies Update Panel.
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileOpen(false)}>
          <div className="mobile-drawer-panel" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <strong style={{ color: '#fff' }}>ToolsBar</strong>
              <button onClick={() => setMobileOpen(false)} style={{ background: 'transparent', border: 'none', color: '#a1a1aa' }}><X size={20} /></button>
            </div>
            <Link to="/members-dashboard" className="nav-item active" onClick={() => setMobileOpen(false)}>Tools Hub</Link>
            <Link to="/portal" className="nav-item" onClick={() => setMobileOpen(false)}>Vault & Support</Link>
            <Link to="/store" className="nav-item" onClick={() => setMobileOpen(false)}>Upgrade Plan</Link>
            {isAdmin && (
              <>
                <Link to="/admin" className="nav-item" onClick={() => setMobileOpen(false)}>Admin CRM</Link>
                <Link to="/admin/update-panel" className="nav-item" onClick={() => setMobileOpen(false)}>Cookies Update Panel</Link>
                <Link to="/admin/extension" className="nav-item" onClick={() => setMobileOpen(false)}>Chrome Extension</Link>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
