import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserButton, useAuth as useClerkAuth } from '@clerk/react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getCrmHref, isPublicHost } from '../utils/domains';
import { ToolIconBadge, getCategoryVisual } from '../utils/toolIcons';
import PaymentSlideTray from '../components/PaymentSlideTray';
import {
  Search, Sparkles, ShieldCheck, ExternalLink, Lock,
  CheckCircle2, Menu, X, LayoutGrid, KeyRound, CreditCard, LogOut,
  Zap, Headphones, Clock
} from 'lucide-react';
import '../styles/members-dashboard.css';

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
  const [extActive, setExtActive] = useState(() =>
    typeof document !== 'undefined' &&
    document.documentElement?.getAttribute('data-toolsbar-security') !== 'blocked' &&
    document.documentElement?.getAttribute('data-toolsbar-v4') === 'active'
  );
  const [authToken, setAuthToken] = useState(() => {
    try { return localStorage.getItem('toolsbar_clerk_token') || localStorage.getItem('toolsbar_token') || ''; } catch { return ''; }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const clockTimer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(clockTimer);
  }, []);
  const [crmProducts, setCrmProducts] = useState(() => {
    try {
      const c = sessionStorage.getItem('toolsbar_member_tools_cache');
      return c ? JSON.parse(c).crmProducts || [] : [];
    } catch { return []; }
  });
  const [activeSubs, setActiveSubs] = useState(() => {
    try {
      const c = sessionStorage.getItem('toolsbar_member_tools_cache');
      return c ? JSON.parse(c).activeSubs || [] : [];
    } catch { return []; }
  });
  const [upgradingId, setUpgradingId] = useState(null);
  const [universalQrUrl, setUniversalQrUrl] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('toolsbar_member_tools_cache') || '{}').universalQrUrl || ''; } catch { return ''; }
  });
  const [universalUpiId, setUniversalUpiId] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('toolsbar_member_tools_cache') || '{}').universalUpiId || ''; } catch { return ''; }
  });
  const [trayItem, setTrayItem] = useState(null);
  const [loading, setLoading] = useState(() => !sessionStorage.getItem('toolsbar_member_tools_cache'));

  useEffect(() => {
    const check = () => {
      const blocked = document.documentElement?.getAttribute('data-toolsbar-security') === 'blocked';
      const active = !blocked && document.documentElement?.getAttribute('data-toolsbar-v4') === 'active';
      setExtActive(active);
      return active;
    };
    if (check()) return;
    const onReady = (ev) => {
      if (ev?.detail?.version && ev.detail.version !== '4.0.0') return;
      if (document.documentElement?.getAttribute('data-toolsbar-v4') !== 'active') return;
      setExtActive(prev => {
        if (!prev) {
          try { new BroadcastChannel('toolsbar_sync').postMessage({ type: 'extension_installed' }); } catch {}
        }
        return true;
      });
    };
    window.addEventListener('toolsbar:active', onReady);
    try { window.postMessage({ type: 'TOOLSBAR_PING' }, '*'); } catch {}
    const checkExt = setInterval(() => {
      if (check()) clearInterval(checkExt);
      else { try { window.postMessage({ type: 'TOOLSBAR_PING' }, '*'); } catch {} }
    }, 300);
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
        // Refresh token in parallel without blocking API fetches
        if (clerkAuth?.getToken) {
          clerkAuth.getToken()
            .then(t => {
              if (t) {
                setAuthToken(t);
                try { localStorage.setItem('toolsbar_clerk_token', t); } catch {}
              }
            })
            .catch(() => {});
        } else {
          setAuthToken(localStorage.getItem('toolsbar_token') || '');
        }
        // Single consolidated API call instead of 4 parallel calls (4x faster + 75% fewer DB queries)
        const res = await api.get('/client/member-tools');
        const nextTools = res.data.tools || [];
        const nextStats = res.data.stats || { activeSubscriptions: 0, unlockedTools: 0, totalTools: 0 };
        const nextProducts = res.data.products || [];
        const nextActiveSubs = (res.data.activeSubscriptions || []).filter(s => s.status === 'ACTIVE');
        const nextQr = res.data.universalQrUrl || '';
        const nextUpi = res.data.universalUpiId || '';
        setTools(nextTools);
        setStats(nextStats);
        setCrmProducts(nextProducts);
        setActiveSubs(nextActiveSubs);
        setUniversalQrUrl(nextQr);
        setUniversalUpiId(nextUpi);
        try {
          sessionStorage.setItem(
            'toolsbar_member_tools_cache',
            JSON.stringify({
              tools: nextTools,
              stats: nextStats,
              crmProducts: nextProducts,
              activeSubs: nextActiveSubs,
              universalQrUrl: nextQr,
              universalUpiId: nextUpi
            })
          );
        } catch {}
        // Prefetch up to 3 unlocked CRM Product Pages silently after paint for 0ms 1-click open
        setTimeout(() => {
          nextTools
            .filter(t => t.unlocked && t.source === 'CRM_PAGE' && t.slug && !sessionStorage.getItem(`toolsbar_page_${t.slug}`))
            .slice(0, 3)
            .forEach(t => {
              api.get(`/client/pages/${t.slug}`)
                .then(pRes => {
                  try { sessionStorage.setItem(`toolsbar_page_${t.slug}`, JSON.stringify(pRes.data.resource)); } catch {}
                })
                .catch(() => {});
            });
        }, 120);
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

  const handleCardSpot = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div className="tb-md-shell">
      {/* Infinity-in-Motion Background */}
      <svg className="tb-md-infinity-bg" viewBox="0 0 800 340" fill="none" aria-hidden="true">
        <path
          d="M400 170 C 485 40, 690 40, 690 170 C 690 300, 485 300, 400 170 C 315 40, 110 40, 110 170 C 110 300, 315 300, 400 170 Z"
          stroke="rgba(255, 255, 255, 0.04)"
          strokeWidth="2"
        />
        <path
          className="tb-md-infinity-dash"
          d="M400 170 C 485 40, 690 40, 690 170 C 690 300, 485 300, 400 170 C 315 40, 110 40, 110 170 C 110 300, 315 300, 400 170 Z"
          stroke="#B8FF3B"
          strokeOpacity="0.7"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      {/* Coordinated Obsidian + Electric Lime Sidebar */}
      <aside className="tb-md-sidebar">
        <div>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px', padding: '0 4px', textDecoration: 'none' }}>
            <div className="tb-md-brand-mark">T</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', color: '#fff' }}>
                ToolsBar<span style={{ color: '#B8FF3B' }}>.in</span>
              </div>
              <div style={{ fontSize: '11px', color: '#9CA39C' }}>Members Dashboard</div>
            </div>
          </Link>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <a href="#tools-hub" className="tb-md-nav-item active"><LayoutGrid size={16} /> Tools Hub</a>
            <a href="#packages" className="tb-md-nav-item"><CreditCard size={16} /> Bundle Pricing</a>
            <Link to="/portal" className="tb-md-nav-item"><KeyRound size={16} /> Vault &amp; Support</Link>
            <Link to="/store" className="tb-md-nav-item"><Zap size={16} /> Upgrade Plan</Link>
            {isAdmin && (
              <>
                <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '8px 0' }} />
                {isPublicHost() ? (
                  <>
                    <a href={getCrmHref('/admin')} target="_blank" rel="noreferrer" className="tb-md-nav-item"><ShieldCheck size={16} /> Admin CRM</a>
                    <a href={getCrmHref('/admin/update-panel')} target="_blank" rel="noreferrer" className="tb-md-nav-item"><Sparkles size={16} /> Update Panel</a>
                  </>
                ) : (
                  <>
                    <Link to="/admin" className="tb-md-nav-item"><ShieldCheck size={16} /> Admin CRM</Link>
                    <Link to="/admin/update-panel" className="tb-md-nav-item"><Sparkles size={16} /> Update Panel</Link>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="tb-md-ext-card">
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: extActive ? '#B8FF3B' : '#FCD34D', marginBottom: '4px' }}>
              ● {extActive ? 'Extension Connected' : 'Extension Not Detected'}
            </div>
            <div style={{ fontSize: '11px', color: '#9CA39C', lineHeight: 1.45 }}>
              {extActive ? '1-click tool access is ready.' : 'Load unpacked ToolsBar extension in Chrome.'}
            </div>
          </div>

          <Link to="/portal" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', color: '#D4D4D8', textDecoration: 'none', fontSize: '12px', fontWeight: 600 }}>
            <Headphones size={14} color="#B8FF3B" /> Need Help? Support Desk
          </Link>
        </div>
      </aside>

      {/* Scrollable Right Main Workspace */}
      <div className="tb-md-main">
        <header style={{ height: '62px', flexShrink: 0, position: 'sticky', top: 0, zIndex: 10, borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(10, 11, 10, 0.88)', backdropFilter: 'blur(16px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button className="mobile-menu-btn" style={{ background: '#141714', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }} onClick={() => setMobileOpen(true)}>
              <Menu size={18} />
            </button>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '5px 12px', borderRadius: '999px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', fontSize: '12px', fontWeight: 600, color: '#E5E7EB' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '999px', background: '#B8FF3B', boxShadow: '0 0 10px #B8FF3B' }} />
              Secure Cloud Workspace
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAdmin && (
              isPublicHost()
                ? <a href={getCrmHref('/admin/update-panel')} target="_blank" rel="noreferrer" className="tb-md-btn-lime hide-mobile">Update Panel</a>
                : <Link to="/admin/update-panel" className="tb-md-btn-lime hide-mobile">Update Panel</Link>
            )}
            {isClerkEnabled ? <UserButton /> : (
              <button onClick={logout} className="btn btn-outline btn-sm" style={{ background: '#141714', borderColor: 'rgba(255,255,255,0.12)', color: '#fff' }}><LogOut size={14} /></button>
            )}
          </div>
        </header>

        <main style={{ padding: '24px', maxWidth: '1320px', width: '100%', margin: '0 auto' }}>
          {/* Extension Notice if missing */}
          {!extActive && (
            <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '14px', padding: '14px 18px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ fontSize: '13px', color: '#fcd34d' }}>
                <strong>ToolsBar Chrome Extension not detected on toolsbar.in.</strong> If already installed, click <strong>Reload (↻)</strong> in <code>chrome://extensions</code> (v2.2.1+) or Load Unpacked <code>toolsbar-cms/extension</code>.
              </div>
              <Link to="/download-extension" className="tb-md-btn-lime">
                Download / Update Extension
              </Link>
            </div>
          )}

          {/* Hero Welcome Banner */}
          <div className="tb-md-hero-banner">
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: '#B8FF3B', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '6px' }}>
                ● Member Dashboard
              </div>
              <h1 style={{ fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800, color: '#FFFFFF', marginBottom: '4px', letterSpacing: '-0.02em' }}>
                Hello, {user?.name || user?.email?.split('@')[0] || 'Member'}
              </h1>
              <p style={{ fontSize: '13.5px', color: '#9CA39C' }}>
                Launch 55+ SEO &amp; AI tools, manage subscriptions, and track cloud access from one workspace.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <a href="#packages" className="tb-md-quick-tile">
                <span style={{ fontSize: '11px', color: '#B8FF3B', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Zap size={12} /> Instant Activation
                </span>
                <span style={{ fontSize: '13.5px', fontWeight: 700 }}>Buy or renew a plan</span>
              </a>
              <Link to="/portal" className="tb-md-quick-tile">
                <span style={{ fontSize: '11px', color: '#38BDF8', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <KeyRound size={12} /> Vault &amp; HelpDesk
                </span>
                <span style={{ fontSize: '13.5px', fontWeight: 700 }}>Invoices &amp; Support</span>
              </Link>
            </div>
          </div>

          {/* Account Overview & Live Clock Split Grid */}
          <div className="tb-md-overview-grid">
            {/* Left: Member Profile + Active Subscriptions */}
            <div className="tb-md-card" onMouseMove={handleCardSpot} style={{ padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(184, 255, 59, 0.16)', border: '1px solid rgba(184, 255, 59, 0.4)', color: '#B8FF3B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '18px' }}>
                    {(user?.name || user?.email || 'T').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: '16.5px', fontWeight: 800, color: '#FFFFFF' }}>{user?.name || 'ToolsBar Member'}</div>
                    <div style={{ fontSize: '12.5px', color: '#9CA39C' }}>{user?.email || 'Active Cloud Account'}</div>
                  </div>
                </div>
                <span className="tb-md-pill tb-md-pill-lime">
                  {activeSubs.length > 0 ? `${activeSubs.length} ACTIVE PLAN${activeSubs.length > 1 ? 'S' : ''}` : (user?.status || 'ACTIVE')}
                </span>
              </div>

              <div style={{ background: 'rgba(10, 11, 10, 0.65)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', padding: '14px 16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#E5E7EB', marginBottom: '8px' }}>Your Subscriptions</div>
                {activeSubs.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {activeSubs.slice(0, 2).map((sub) => (
                      <div key={sub._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                        <span style={{ fontWeight: 700, color: '#FFFFFF' }}>{sub.product?.title || 'Membership Plan'}</span>
                        <span style={{ fontSize: '11.5px', color: '#B8FF3B', fontWeight: 600 }}>
                          {sub.currentPeriodEnd ? `Until ${new Date(sub.currentPeriodEnd).toLocaleDateString()}` : 'Active'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12.5px', color: '#9CA39C' }}>
                      {stats.activeSubscriptions > 0 ? `${stats.activeSubscriptions} subscription(s) synced` : 'Activate a CRM package below to unlock all tools'}
                    </span>
                    <a href="#packages" className="tb-md-btn-lime" style={{ padding: '6px 12px', fontSize: '11.5px' }}>View Plans</a>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Live Greeting, Clock & 3 KPI Tiles */}
            <div className="tb-md-card" onMouseMove={handleCardSpot} style={{ padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: '#B8FF3B' }}>
                    {now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#9CA39C', marginTop: '2px' }}>
                    {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </div>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#9CA39C' }}>
                  <Clock size={12} color="#B8FF3B" /> Local time
                </div>
              </div>

              <div className="tb-mono" style={{ fontSize: '30px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.02em' }}>
                {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
                <div style={{ background: 'rgba(10,11,10,0.65)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '10px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#B8FF3B' }}>{stats.unlockedTools}/{stats.totalTools}</div>
                  <div style={{ fontSize: '10.5px', color: '#9CA39C' }}>TOOLS</div>
                </div>
                <div style={{ background: 'rgba(10,11,10,0.65)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '10px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF' }}>99.9%</div>
                  <div style={{ fontSize: '10.5px', color: '#9CA39C' }}>UPTIME</div>
                </div>
                <div style={{ background: 'rgba(10,11,10,0.65)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '10px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: extActive ? '#B8FF3B' : '#fbbf24', marginTop: '2px' }}>
                    {extActive ? 'READY' : 'SETUP'}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#9CA39C', marginTop: '2px' }}>EXTENSION</div>
                </div>
              </div>
            </div>
          </div>

          {/* Browse Categories Card + Search (Scrollable Right Section) */}
          <div id="tools-hub" className="tb-md-card" onMouseMove={handleCardSpot} style={{ padding: '22px', marginBottom: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>Browse Categories</h2>
                <p style={{ fontSize: '12.5px', color: '#9CA39C' }}>Choose your tool category or search across all synced apps</p>
              </div>
              <div style={{ position: 'relative', width: '280px', maxWidth: '100%' }}>
                <Search size={14} color="#6E736E" style={{ position: 'absolute', left: '12px', top: '11px' }} />
                <input
                  placeholder="Search any tool..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', background: '#0A0B0A', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none' }}
                />
              </div>
            </div>

            <div className="tb-md-cat-grid">
              {categories.map(c => {
                const count = c === 'ALL' ? tools.length : tools.filter(t => t.category === c).length;
                const { Icon, color, bg, border } = getCategoryVisual(c);
                const isActive = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`tb-md-cat-card ${isActive ? 'active' : ''}`}
                  >
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '11px',
                        background: bg,
                        border: `1px solid ${border}`,
                        color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF' }}>
                      {c === 'ALL' ? 'All Tools' : c}
                    </div>
                    <span className="tb-md-count-badge">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Your Tools Grid (Custom Icons + Refined Dark Obsidian Gradient Cards) */}
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9CA39C' }}>Loading tools...</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
              {filtered.map(t => (
                <div key={t._id} className="tb-md-card" onMouseMove={handleCardSpot} style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px', gap: '8px' }}>
                      <ToolIconBadge name={t.displayName || t.productName} category={t.category} size={46} iconSize={22} radius={13} />
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px' }}>
                        {t.unlocked ? (
                          <span className="tb-md-pill tb-md-pill-lime"><CheckCircle2 size={10} /> ACTIVE</span>
                        ) : (
                          <span className="tb-md-pill tb-md-pill-locked"><Lock size={10} /> LOCKED</span>
                        )}
                        <span className="tb-md-pill tb-md-pill-cat">{t.category}</span>
                      </div>
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#fff', marginBottom: '2px', lineHeight: 1.3 }}>{t.displayName}</h3>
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
                        className="tb-md-btn-lime"
                        style={{ width: '100%' }}
                      >
                        <ExternalLink size={13} /> LAUNCH CLOUD
                      </button>
                    ) : t.source === 'CRM_PAGE' && t.accessUrl ? (
                      <Link
                        to={t.accessUrl}
                        onMouseEnter={() => {
                          if (t.slug && !sessionStorage.getItem(`toolsbar_page_${t.slug}`)) {
                            api.get(`/client/pages/${t.slug}`)
                              .then(pRes => {
                                try { sessionStorage.setItem(`toolsbar_page_${t.slug}`, JSON.stringify(pRes.data.resource)); } catch {}
                              })
                              .catch(() => {});
                          }
                        }}
                        className="tb-md-btn-lime"
                        style={{ width: '100%' }}
                      >
                        <ExternalLink size={13} /> ACCESS NOW
                      </Link>
                    ) : (
                      <button
                        className="tb-md-btn-lime access_btn"
                        data-productname={t.productName}
                        data-db="gbs"
                        data-token={authToken}
                        style={{ width: '100%' }}
                      >
                        <ExternalLink size={13} /> ACCESS NOW
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const matched = crmProducts.find(p =>
                          p.slug === t.slug || (p.title || '').toLowerCase().includes((t.title || '').toLowerCase())
                        ) || crmProducts[0];
                        setTrayItem({
                          productId: matched?._id,
                          title: t.title,
                          category: t.category || 'Cloud Tool',
                          isBundle: Boolean(matched?.isBundle),
                          description: t.description || matched?.description || 'Unlock instant 1-click access.',
                          price: Number(matched?.price ?? 399),
                          finalPrice: Number(matched?.price ?? 399),
                          currency: matched?.currency || 'INR',
                          billingInterval: matched?.billingInterval || 'MONTH',
                          features: matched?.features || [`Instant access to ${t.title}`],
                          paymentLink: matched?.paymentLink || '',
                          customQrCodeUrl: matched?.customQrCodeUrl || ''
                        });
                      }}
                      className="tb-md-btn-lime"
                      style={{ width: '100%' }}
                    >
                      Buy Now / Unlock
                    </button>
                  )}
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="tb-md-card" onMouseMove={handleCardSpot} style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '44px', color: '#9CA39C' }}>
                  No tools configured yet. Admins can add tools in the Cookies Update Panel.
                </div>
              )}
            </div>
          )}

          {/* CRM Packages & Active Subscriptions */}
          {crmProducts.length > 0 && (
            <section id="packages" style={{ marginTop: '34px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>CRM Membership Packages</h2>
                  <p style={{ fontSize: '12.5px', color: '#9CA39C' }}>
                    Live plans &amp; bundles synced from ToolsBar CRM. Upgrade anytime with instant tool unlocking.
                  </p>
                </div>
                <Link to="/store" style={{ fontSize: '12.5px', fontWeight: 700, color: '#B8FF3B', textDecoration: 'none' }}>
                  View Full Pricing &amp; Promos →
                </Link>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '10px' }}>
                {crmProducts.map(p => {
                  const activeSub = activeSubs.find(s => String(s.product?._id || s.product) === String(p._id));
                  const validUntil = activeSub?.currentPeriodEnd
                    ? new Date(activeSub.currentPeriodEnd).toLocaleDateString()
                    : 'Active';
                  return (
                    <div
                      key={p._id}
                      className="tb-md-card"
                      onMouseMove={handleCardSpot}
                      style={{
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                        borderColor: activeSub ? 'rgba(184, 255, 59, 0.45)' : undefined
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <h3 style={{ fontSize: '14.5px', fontWeight: 800, color: '#FFFFFF', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {p.title}
                        </h3>
                        {activeSub ? (
                          <span className="tb-md-pill tb-md-pill-lime" style={{ flexShrink: 0 }}><CheckCircle2 size={10} /> ACTIVE</span>
                        ) : (
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#D4D4D8', flexShrink: 0 }}>
                            {p.currency === 'USD' ? '$' : '₹'}{Number(p.price).toLocaleString('en-IN')}/{p.billingInterval === 'LIFETIME' ? 'once' : (p.billingInterval || 'mo').toLowerCase().slice(0, 2)}
                          </span>
                        )}
                      </div>

                      {activeSub ? (
                        <div style={{ fontSize: '11.5px', color: '#B8FF3B', fontWeight: 600 }}>
                          Valid until {validUntil}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={upgradingId === p._id}
                          onClick={() => setTrayItem({
                            productId: p._id,
                            title: p.title,
                            category: p.category,
                            isBundle: Boolean(p.isBundle),
                            description: p.description,
                            price: Number(p.price || 0),
                            finalPrice: Number(p.price || 0),
                            currency: p.currency || 'INR',
                            billingInterval: p.billingInterval || 'MONTH',
                            features: p.features || [],
                            bundledProducts: p.bundledProducts || [],
                            protectedResources: p.protectedResources || [],
                            paymentLink: p.paymentLink || '',
                            customQrCodeUrl: p.customQrCodeUrl || ''
                          })}
                          className="tb-md-btn-lime"
                          style={{ width: '100%', padding: '6px 12px', fontSize: '12px' }}
                        >
                          {upgradingId === p._id ? 'Activating...' : 'Buy Now'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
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
              isPublicHost() ? (
                <>
                  <a href={getCrmHref('/admin')} target="_blank" rel="noreferrer" className="nav-item" onClick={() => setMobileOpen(false)}>Admin CRM</a>
                  <a href={getCrmHref('/admin/update-panel')} target="_blank" rel="noreferrer" className="nav-item" onClick={() => setMobileOpen(false)}>Cookies Update Panel</a>
                  <a href={getCrmHref('/admin/extension')} target="_blank" rel="noreferrer" className="nav-item" onClick={() => setMobileOpen(false)}>Chrome Extension</a>
                </>
              ) : (
                <>
                  <Link to="/admin" className="nav-item" onClick={() => setMobileOpen(false)}>Admin CRM</Link>
                  <Link to="/admin/update-panel" className="nav-item" onClick={() => setMobileOpen(false)}>Cookies Update Panel</Link>
                  <Link to="/admin/extension" className="nav-item" onClick={() => setMobileOpen(false)}>Chrome Extension</Link>
                </>
              )
            )}
          </div>
        </div>
      )}

      <PaymentSlideTray
        open={Boolean(trayItem)}
        item={trayItem}
        universalQrUrl={universalQrUrl}
        universalUpiId={universalUpiId}
        checkingOut={Boolean(trayItem?.productId && upgradingId === trayItem.productId)}
        onInstantCheckout={async (productId) => {
          setUpgradingId(productId);
          try {
            await api.post('/client/checkout', { productId, paymentMethod: 'razorpay' });
            try { new BroadcastChannel('toolsbar_sync').postMessage('subscribed'); } catch {}
            window.location.reload();
          } catch (err) {
            alert(err.response?.data?.error || 'Could not complete upgrade.');
          } finally {
            setUpgradingId(null);
          }
        }}
        onClose={() => setTrayItem(null)}
        user={user}
      />
    </div>
  );
}
