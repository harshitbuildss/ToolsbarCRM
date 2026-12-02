import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Key, Plus, Trash2, Copy, Code2, X, CheckCircle2 } from 'lucide-react';

export default function AdminIntegrations() {
  const [keys, setKeys] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [newKeySecret, setNewKeySecret] = useState(null);
  const [snippetTab, setSnippetTab] = useState('WORDPRESS');
  const [form, setForm] = useState({ name: '', platform: 'WORDPRESS', webhookUrl: '' });

  const load = async () => {
    const res = await api.get('/admin/api-keys');
    setKeys(res.data.keys || []);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/api-keys', form);
      setNewKeySecret(res.data.plainTextKey);
      setModalOpen(false);
      setForm({ name: '', platform: 'WORDPRESS', webhookUrl: '' });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create API key.');
    }
  };

  const handleRevoke = async (id) => {
    if (!window.confirm('Revoke this API key immediately?')) return;
    await api.delete(`/admin/api-keys/${id}`);
    load();
  };

  const baseUrl = window.location.origin;

  const snippets = {
    WORDPRESS: `// WordPress Shortcode: [toolsbar_protect product="pro-all-access"]Secret Content[/toolsbar_protect]
add_shortcode('toolsbar_protect', function($atts, $content = null) {
    $user = wp_get_current_user();
    if (!$user->exists()) return '<p>Please log in to view this content.</p>';
    $res = wp_remote_get('${baseUrl}/api/v1/access/check?email=' . urlencode($user->user_email) . '&productSlug=' . urlencode($atts['product']), [
        'headers' => ['X-API-Key' => 'YOUR_TB_LIVE_API_KEY']
    ]);
    $data = json_decode(wp_remote_retrieve_body($res), true);
    return !empty($data['hasAccess']) ? do_shortcode($content) : '<p>Upgrade your plan to unlock.</p>';
});`,
    JAVASCRIPT: `// React / Next.js / Vibe-Coded App Entitlement Check
const res = await fetch('${baseUrl}/api/v1/access/check?email=user@example.com&productSlug=pro-all-access', {
  headers: { 'X-API-Key': 'YOUR_TB_LIVE_API_KEY' }
});
const { hasAccess, activePlans } = await res.json();
if (hasAccess) {
  console.log('Unlocked plans:', activePlans);
}`,
    CURL: `# 1. Check User Access
curl -H "X-API-Key: YOUR_TB_LIVE_API_KEY" "${baseUrl}/api/v1/access/check?email=user@example.com"

# 2. List All Products & Bundles
curl -H "X-API-Key: YOUR_TB_LIVE_API_KEY" "${baseUrl}/api/v1/products"

# 3. Create Hosted Checkout Link
curl -X POST -H "X-API-Key: YOUR_TB_LIVE_API_KEY" -H "Content-Type: application/json" \\
  -d '{"productSlug":"pro-all-access"}' "${baseUrl}/api/v1/checkout/session"`
  };

  return (
    <AdminLayout title="SaaS API & External Integrations" breadcrumb="SaaS API & SDK / API Keys & Webhooks">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>
          Connect WordPress, custom-coded apps, vibe-coded apps, or e-commerce stores to Toolsbar as your headless membership backend.
        </p>
        <button onClick={() => setModalOpen(true)} className="btn btn-primary"><Plus size={15} /> Generate API Key</button>
      </div>

      {/* Newly Created Key Banner */}
      {newKeySecret && (
        <div className="saas-card" style={{ padding: '18px', marginBottom: '20px', background: '#ecfdf5', borderColor: '#6ee7b7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <strong style={{ color: '#065f46', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle2 size={16} /> Copy your new API Key now (shown only once!):
            </strong>
            <button onClick={() => setNewKeySecret(null)} className="btn btn-outline btn-sm"><X size={13} /></button>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <code style={{ flex: 1, background: '#fff', padding: '10px', borderRadius: '8px', fontSize: '13px', border: '1px solid #a7f3d0' }}>{newKeySecret}</code>
            <button className="btn btn-dark btn-sm" onClick={() => { navigator.clipboard.writeText(newKeySecret); alert('API Key copied!'); }}>
              <Copy size={13} /> Copy
            </button>
          </div>
        </div>
      )}

      {/* API Keys Table */}
      <div className="saas-card" style={{ overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #e5e7eb', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Key size={16} color="#7c3aed" /> Active Integrations ({keys.length})
        </div>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>App / Site Name</th>
              <th>Platform</th>
              <th>Key Prefix</th>
              <th>Requests</th>
              <th>Last Used</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {keys.map(k => (
              <tr key={k._id}>
                <td style={{ fontWeight: 700 }}>{k.name}</td>
                <td><span className="pill pill-purple">{k.platform}</span></td>
                <td style={{ fontFamily: 'monospace', fontSize: '12.5px' }}>{k.keyPrefix}</td>
                <td>{k.requestCount || 0}</td>
                <td style={{ fontSize: '12px', color: '#6b7280' }}>{k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : 'Never'}</td>
                <td>
                  <button onClick={() => handleRevoke(k._id)} className="btn btn-danger-soft btn-sm"><Trash2 size={13} /> Revoke</button>
                </td>
              </tr>
            ))}
            {keys.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: '#9ca3af' }}>No API keys generated yet.</td></tr>
            )}
          </tbody>
        </table></div>
      </div>

      {/* Universal SDK & Integration Code Snippets */}
      <div className="saas-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Code2 size={18} color="#7c3aed" /> Universal Headless API Snippets (`/api/v1`)
          </h3>
          <div style={{ display: 'flex', gap: '6px' }}>
            {['WORDPRESS', 'JAVASCRIPT', 'CURL'].map(t => (
              <button key={t} onClick={() => setSnippetTab(t)} className={`btn btn-sm ${snippetTab === t ? 'btn-dark' : 'btn-outline'}`}>{t}</button>
            ))}
          </div>
        </div>
        <pre style={{ background: '#0f172a', color: '#e2e8f0', padding: '16px', borderRadius: '12px', fontSize: '12.5px', overflowX: 'auto', fontFamily: 'JetBrains Mono, monospace', lineHeight: 1.55 }}>
          {snippets[snippetTab]}
        </pre>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '460px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Generate SaaS API Key</h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="input" required placeholder="Integration Name (e.g. My WordPress Blog)" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <select className="input" value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>
                <option value="WORDPRESS">WordPress Site</option>
                <option value="VIBE_CODED">Vibe-Coded App (Lovable / Bolt / v0)</option>
                <option value="CUSTOM_APP">Custom Coded App (React / Node / Python)</option>
                <option value="ECOMMERCE">E-Commerce Store</option>
              </select>
              <input className="input" placeholder="Webhook URL (optional, https://...)" value={form.webhookUrl} onChange={e => setForm({ ...form, webhookUrl: e.target.value })} />
              <button type="submit" className="btn btn-primary">Create API Key</button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
