import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import {
  Cloud, Plus, Save, Trash2, Activity, Shield, Globe, Lock,
  CheckCircle2, AlertCircle, RefreshCw, Sliders, Users, Eye
} from 'lucide-react';

const EMPTY_FORM = {
  slug: '',
  displayName: '',
  category: 'Assets',
  targetOrigin: '',
  redirectPath: '/',
  customDomain: '',
  cookieData: '',
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
  sessionTimeSeconds: 600,
  proxyConfig: { enabled: false, provider: 'none', ip: '', port: '', username: '', password: '' },
  quotas: { dailySearchLimit: 0, dailyDownloadLimit: 0, blockedPathsText: '/account, /billing, /logout' },
  linkedProducts: []
};

export default function AdminCloudPanel() {
  const [tab, setTab] = useState('tools');
  const [tools, setTools] = useState([]);
  const [products, setProducts] = useState([]);
  const [proxySettings, setProxySettings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTool, setEditingTool] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [proxyStatus, setProxyStatus] = useState(null);

  const [analyticsTool, setAnalyticsTool] = useState(null);
  const [analyticsTab, setAnalyticsTab] = useState('live');
  const [analyticsData, setAnalyticsData] = useState({ live: [], history: [] });

  const [proxyForm, setProxyForm] = useState({ provider: 'webshare', apiToken: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [tRes, pRes, psRes] = await Promise.all([
        api.get('/cloud/admin/tools'),
        api.get('/admin/products'),
        api.get('/cloud/admin/proxy-settings')
      ]);
      setTools(tRes.data.tools || []);
      setProducts(pRes.data.products || []);
      setProxySettings(psRes.data.settings || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const openCreate = () => {
    setEditingTool(null);
    setForm(EMPTY_FORM);
    setProxyStatus(null);
    setModalOpen(true);
  };

  const openEdit = (tool) => {
    setEditingTool(tool);
    setForm({
      slug: tool.slug,
      displayName: tool.displayName,
      category: tool.category || 'Assets',
      targetOrigin: tool.targetOrigin,
      redirectPath: tool.redirectPath || '/',
      customDomain: tool.customDomain || '',
      cookieData: '', // Never pre-fill raw cookies; paste only when replacing
      userAgent: tool.userAgent || EMPTY_FORM.userAgent,
      sessionTimeSeconds: tool.sessionTimeSeconds || 600,
      proxyConfig: tool.proxyConfig || EMPTY_FORM.proxyConfig,
      quotas: {
        dailySearchLimit: tool.quotas?.dailySearchLimit || 0,
        dailyDownloadLimit: tool.quotas?.dailyDownloadLimit || 0,
        blockedPathsText: (tool.quotas?.blockedPaths || []).join(', ')
      },
      linkedProducts: (tool.linkedProducts || []).map(p => p._id || p)
    });
    setProxyStatus(null);
    setModalOpen(true);
  };

  const handleSaveTool = async (e) => {
    e.preventDefault();
    const blockedPaths = (form.quotas.blockedPathsText || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const payload = {
      slug: form.slug,
      displayName: form.displayName,
      category: form.category,
      targetOrigin: form.targetOrigin,
      redirectPath: form.redirectPath,
      customDomain: form.customDomain,
      userAgent: form.userAgent,
      sessionTimeSeconds: Number(form.sessionTimeSeconds) || 600,
      proxyConfig: form.proxyConfig,
      quotas: {
        dailySearchLimit: Number(form.quotas.dailySearchLimit) || 0,
        dailyDownloadLimit: Number(form.quotas.dailyDownloadLimit) || 0,
        blockedPaths
      },
      linkedProducts: form.linkedProducts
    };

    if (form.cookieData.trim()) {
      try {
        JSON.parse(form.cookieData.trim());
      } catch {
        alert('Cookie Data must be a valid JSON array.');
        return;
      }
      payload.cookieData = form.cookieData.trim();
    } else if (!editingTool) {
      alert('Please paste the JSON cookie array for the new Cloud Tool.');
      return;
    }

    try {
      if (editingTool) {
        await api.put(`/cloud/admin/tools/${editingTool._id}`, payload);
      } else {
        await api.post('/cloud/admin/tools', payload);
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save Cloud Tool.');
    }
  };

  const handleCheckProxy = async () => {
    setProxyStatus({ type: 'info', text: 'Checking proxy...' });
    try {
      const res = await api.post('/cloud/admin/proxy-check', {
        ip: form.proxyConfig.ip,
        port: form.proxyConfig.port
      });
      setProxyStatus({ type: 'ok', text: res.data.message });
    } catch (err) {
      setProxyStatus({ type: 'err', text: err.response?.data?.error || 'Proxy unreachable.' });
    }
  };

  const handleFetchProxy = async () => {
    try {
      const provider = form.proxyConfig.provider === 'none' ? 'webshare' : form.proxyConfig.provider;
      const res = await api.post('/cloud/admin/proxy-fetch', { provider });
      setForm(prev => ({ ...prev, proxyConfig: res.data.proxy }));
      setProxyStatus({ type: 'ok', text: `Fetched ${provider} proxy ${res.data.proxy.ip}:${res.data.proxy.port}` });
    } catch (err) {
      setProxyStatus({ type: 'err', text: err.response?.data?.error || 'Failed to fetch proxy.' });
    }
  };

  const openAnalytics = async (tool) => {
    setAnalyticsTool(tool);
    setTab('analytics');
    const res = await api.get(`/cloud/admin/analytics/${tool._id}`);
    setAnalyticsData({ live: res.data.live || [], history: res.data.history || [] });
  };

  const handleSaveProxyToken = async (e) => {
    e.preventDefault();
    try {
      await api.post('/cloud/admin/proxy-settings', proxyForm);
      setProxyForm(prev => ({ ...prev, apiToken: '' }));
      loadAll();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save token.');
    }
  };

  const toggleProduct = (id) => {
    setForm(prev => ({
      ...prev,
      linkedProducts: prev.linkedProducts.includes(id)
        ? prev.linkedProducts.filter(x => x !== id)
        : [...prev.linkedProducts, id]
    }));
  };

  const totalLive = tools.reduce((sum, t) => sum + (t.liveUsers || 0), 0);

  return (
    <AdminLayout title="Cloud Proxy Panel" breadcrumb="Extension & Tools / Cloud Reverse-Proxy Panel">
      {/* Top Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'tools', label: 'My Cloud Tools', icon: Cloud },
            { id: 'analytics', label: 'Live & Analytics', icon: Activity },
            { id: 'proxies', label: 'Proxy Settings', icon: Shield }
          ].map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-outline'}`}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>
        <button onClick={openCreate} className="btn btn-primary btn-sm">
          <Plus size={14} /> Add Cloud Tool
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid-cards-3" style={{ marginBottom: '22px' }}>
        <div className="saas-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 600 }}>Configured Cloud Tools</div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '4px' }}>{tools.length}</div>
        </div>
        <div className="saas-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 600 }}>Live Active Sessions</div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#10b981', marginTop: '4px' }}>{totalLive}</div>
        </div>
        <div className="saas-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 600 }}>Saved Proxy Providers</div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#6366f1', marginTop: '4px' }}>{proxySettings.length}</div>
        </div>
      </div>

      {/* TAB 1: MY CLOUD TOOLS */}
      {tab === 'tools' && (
        <div className="saas-card" style={{ overflowX: 'auto' }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>Loading Cloud Tools...</div>
          ) : tools.length === 0 ? (
            <div style={{ padding: '44px', textAlign: 'center', color: '#6b7280' }}>
              No Cloud Tools configured yet. Click <strong>Add Cloud Tool</strong> to set up Envato, Semrush, or any custom-domain tool.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tool</th>
                  <th>Custom Domain / Target</th>
                  <th>Quotas & Restrictions</th>
                  <th>Cookies</th>
                  <th>Live</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tools.map(tool => (
                  <tr key={tool._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{
                          width: '9px', height: '9px', borderRadius: '50%',
                          background: tool.hasEncryptedCookies ? '#10b981' : '#ef4444'
                        }} />
                        <div>
                          <div style={{ fontWeight: 700 }}>{tool.displayName}</div>
                          <div style={{ fontSize: '11.5px', color: '#6b7280' }}>slug: <code>{tool.slug}</code></div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#4f46e5' }}>
                        {tool.customDomain || `localhost:8000/__tb/${tool.slug}`}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#6b7280' }}>{tool.targetOrigin}</div>
                    </td>
                    <td style={{ fontSize: '12px' }}>
                      <div>Searches: <strong>{tool.quotas?.dailySearchLimit || '∞'}</strong>/day</div>
                      <div>Downloads: <strong>{tool.quotas?.dailyDownloadLimit || '∞'}</strong>/day</div>
                      {tool.quotas?.blockedPaths?.length > 0 && (
                        <div style={{ color: '#e11d48' }}>Blocked: {tool.quotas.blockedPaths.join(', ')}</div>
                      )}
                    </td>
                    <td>
                      <span className="pill pill-green" style={{ fontSize: '11px' }}>
                        <Lock size={11} /> {tool.cookieCount} Encrypted
                      </span>
                    </td>
                    <td><strong>{tool.liveUsers || 0}</strong></td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={() => openEdit(tool)} className="btn btn-outline btn-sm"><Eye size={13} /> View / Edit</button>
                        <button onClick={() => openAnalytics(tool)} className="btn btn-outline btn-sm"><Activity size={13} /></button>
                        <button
                          onClick={async () => {
                            if (window.confirm(`Delete ${tool.displayName}?`)) {
                              await api.delete(`/cloud/admin/tools/${tool._id}`);
                              loadAll();
                            }
                          }}
                          className="btn btn-outline btn-sm"
                          style={{ color: '#dc2626' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 2: ANALYTICS */}
      {tab === 'analytics' && (
        <div className="saas-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Users size={18} color="#4f46e5" />
              <h3 style={{ fontWeight: 700, fontSize: '16px' }}>
                {analyticsTool ? `Analytics for ${analyticsTool.displayName}` : 'Select a tool to inspect'}
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {tools.map(t => (
                <button
                  key={t._id}
                  onClick={() => openAnalytics(t)}
                  className={`btn btn-sm ${analyticsTool?._id === t._id ? 'btn-primary' : 'btn-outline'}`}
                >
                  {t.displayName}
                </button>
              ))}
            </div>
          </div>

          {analyticsTool && (
            <>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <button onClick={() => setAnalyticsTab('live')} className={`btn btn-sm ${analyticsTab === 'live' ? 'btn-dark' : 'btn-outline'}`}>
                  Live Users ({analyticsData.live.length})
                </button>
                <button onClick={() => setAnalyticsTab('history')} className={`btn btn-sm ${analyticsTab === 'history' ? 'btn-dark' : 'btn-outline'}`}>
                  Session History ({analyticsData.history.length})
                </button>
                <button onClick={() => openAnalytics(analyticsTool)} className="btn btn-outline btn-sm">
                  <RefreshCw size={13} /> Refresh
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Searches / Downloads</th>
                      <th>Ends On</th>
                      <th>Account</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analyticsTab === 'live' ? analyticsData.live : analyticsData.history).map(row => (
                      <tr key={row._id}>
                        <td style={{ fontWeight: 600 }}>{row.username || '—'}</td>
                        <td>{row.email}</td>
                        <td>
                          <span className={`pill ${row.status === 'ACTIVE' ? 'pill-green' : 'pill-rose'}`}>
                            {row.status}
                          </span>
                        </td>
                        <td>{row.searchCount || 0} searches / {row.downloadCount || 0} downloads</td>
                        <td>{new Date(row.expiresAt).toLocaleString()}</td>
                        <td>{row.accountLabel || 'Account 1'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: PROXY SETTINGS */}
      {tab === 'proxies' && (
        <div className="grid-cards-2">
          <form onSubmit={handleSaveProxyToken} className="saas-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ fontWeight: 700, fontSize: '16px' }}>Proxy Provider API Token</h3>
            <select
              className="input"
              value={proxyForm.provider}
              onChange={e => setProxyForm({ ...proxyForm, provider: e.target.value })}
            >
              <option value="webshare">Webshare</option>
              <option value="iproyal">IPRoyal</option>
              <option value="custom">Custom</option>
            </select>
            <input
              className="input"
              required
              placeholder="Paste Proxy Provider API Token"
              value={proxyForm.apiToken}
              onChange={e => setProxyForm({ ...proxyForm, apiToken: e.target.value })}
            />
            <button type="submit" className="btn btn-primary"><Save size={14} /> Save Encrypted Token</button>
          </form>

          <div className="saas-card" style={{ padding: '20px' }}>
            <h3 style={{ fontWeight: 700, fontSize: '16px', marginBottom: '12px' }}>Saved Tokens</h3>
            {proxySettings.length === 0 ? (
              <p style={{ color: '#6b7280', fontSize: '13px' }}>No proxy provider tokens saved yet.</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Provider</th><th>Token (Masked)</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {proxySettings.map(s => (
                    <tr key={s._id}>
                      <td style={{ fontWeight: 700, textTransform: 'capitalize' }}>{s.provider}</td>
                      <td><code>{s.tokenPartial}</code></td>
                      <td>
                        <button
                          onClick={async () => { await api.delete(`/cloud/admin/proxy-settings/${s._id}`); loadAll(); }}
                          className="btn btn-outline btn-sm"
                          style={{ color: '#dc2626' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ADD / EDIT CLOUD TOOL MODAL */}
      {modalOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <form
            onSubmit={handleSaveTool}
            className="saas-card"
            style={{ width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>
                {editingTool ? `Edit Cloud Tool: ${editingTool.displayName}` : 'Add New Cloud Tool'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm">Close</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700 }}>Tool Slug *</label>
                <input
                  className="input"
                  required
                  disabled={Boolean(editingTool)}
                  placeholder="e.g. envato"
                  value={form.slug}
                  onChange={e => setForm({ ...form, slug: e.target.value })}
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700 }}>Display Name *</label>
                <input
                  className="input"
                  required
                  placeholder="e.g. Envato Elements"
                  value={form.displayName}
                  onChange={e => setForm({ ...form, displayName: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700 }}>Target Origin URL *</label>
                <input
                  className="input"
                  required
                  placeholder="https://elements.envato.com"
                  value={form.targetOrigin}
                  onChange={e => setForm({ ...form, targetOrigin: e.target.value })}
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700 }}>Custom Domain (Optional)</label>
                <input
                  className="input"
                  placeholder="envato.toolsbarcrm.vercel.app"
                  value={form.customDomain}
                  onChange={e => setForm({ ...form, customDomain: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Lock size={12} color="#10b981" /> Cookie Data (JSON — AES-256-GCM Encrypted, Never Exposed)
              </label>
              {editingTool && (
                <div style={{ fontSize: '11.5px', color: '#059669', background: '#ecfdf5', padding: '6px 10px', borderRadius: '6px', margin: '4px 0' }}>
                  Current status: <code>{editingTool.cookieMask}</code>. Leave blank to keep existing encrypted cookies, or paste new JSON below to replace.
                </div>
              )}
              <textarea
                className="input"
                rows={4}
                style={{ fontFamily: 'monospace', fontSize: '11.5px' }}
                placeholder='[{"name":"...","value":"...","domain":".envato.com"}]'
                value={form.cookieData}
                onChange={e => setForm({ ...form, cookieData: e.target.value })}
              />
            </div>

            {/* Feature & Quota Controls */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 800, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sliders size={13} color="#4f46e5" /> Feature & Quota Limits (Python Proxy Enforced)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600 }}>Daily Search Limit (0=∞)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={form.quotas.dailySearchLimit}
                    onChange={e => setForm({ ...form, quotas: { ...form.quotas, dailySearchLimit: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600 }}>Daily Download Limit (0=∞)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={form.quotas.dailyDownloadLimit}
                    onChange={e => setForm({ ...form, quotas: { ...form.quotas, dailyDownloadLimit: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600 }}>Session Time (sec)</label>
                  <input
                    className="input"
                    type="number"
                    min="60"
                    value={form.sessionTimeSeconds}
                    onChange={e => setForm({ ...form, sessionTimeSeconds: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ marginTop: '8px' }}>
                <label style={{ fontSize: '11px', fontWeight: 600 }}>Blocked Paths / Features (comma-separated)</label>
                <input
                  className="input"
                  placeholder="/account, /billing, /logout, /pricing"
                  value={form.quotas.blockedPathsText}
                  onChange={e => setForm({ ...form, quotas: { ...form.quotas, blockedPathsText: e.target.value } })}
                />
              </div>
            </div>

            {/* Proxy Config */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ fontSize: '12.5px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={form.proxyConfig.enabled}
                    onChange={e => setForm({ ...form, proxyConfig: { ...form.proxyConfig, enabled: e.target.checked } })}
                  />
                  Enable Upstream Proxy
                </label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button type="button" onClick={handleFetchProxy} className="btn btn-outline btn-sm">Fetch Proxy</button>
                  <button type="button" onClick={handleCheckProxy} className="btn btn-outline btn-sm">Check Proxy</button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
                <input className="input" placeholder="IP" value={form.proxyConfig.ip} onChange={e => setForm({ ...form, proxyConfig: { ...form.proxyConfig, ip: e.target.value } })} />
                <input className="input" placeholder="Port" value={form.proxyConfig.port} onChange={e => setForm({ ...form, proxyConfig: { ...form.proxyConfig, port: e.target.value } })} />
                <input className="input" placeholder="Username" value={form.proxyConfig.username} onChange={e => setForm({ ...form, proxyConfig: { ...form.proxyConfig, username: e.target.value } })} />
                <input className="input" type="password" placeholder="Password" value={form.proxyConfig.password} onChange={e => setForm({ ...form, proxyConfig: { ...form.proxyConfig, password: e.target.value } })} />
              </div>
              {proxyStatus && (
                <div style={{ marginTop: '8px', fontSize: '12px', color: proxyStatus.type === 'ok' ? '#059669' : '#dc2626', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {proxyStatus.type === 'ok' ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />} {proxyStatus.text}
                </div>
              )}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700 }}>User Agent</label>
              <input className="input" value={form.userAgent} onChange={e => setForm({ ...form, userAgent: e.target.value })} />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700 }}>Unlocked By CRM Plans</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                {products.map(p => (
                  <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', background: '#f1f5f9', padding: '5px 10px', borderRadius: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.linkedProducts.includes(p._id)} onChange={() => toggleProduct(p._id)} />
                    {p.title}
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }}>
              <Save size={15} /> {editingTool ? 'Save Cloud Tool Changes' : 'Create Cloud Tool'}
            </button>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
