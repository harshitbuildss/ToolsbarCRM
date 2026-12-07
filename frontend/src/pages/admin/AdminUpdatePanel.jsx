import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Search, Plus, Save, Trash2, Puzzle, ExternalLink, RefreshCw } from 'lucide-react';

export default function AdminUpdatePanel() {
  const [sessions, setSessions] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    productName: '',
    displayName: '',
    category: 'SEO',
    redirectUrl: '',
    dataType: 'Cookies',
    sessionData: '[{"name":"","value":""}]',
    linkedProducts: []
  });

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, pRes] = await Promise.all([
        api.get('/admin/tool-sessions', { params: { search } }),
        api.get('/admin/products')
      ]);
      setSessions(sRes.data.sessions || []);
      setProducts(pRes.data.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      JSON.parse(form.sessionData);
    } catch {
      alert('Data (JSON) must be valid JSON array.');
      return;
    }
    try {
      await api.post('/admin/tool-sessions', form);
      setForm({
        productName: '',
        displayName: '',
        category: 'SEO',
        redirectUrl: '',
        dataType: 'Cookies',
        sessionData: '[{"name":"","value":""}]',
        linkedProducts: []
      });
      try { new BroadcastChannel('toolsbar_sync').postMessage({ type: 'tool_session_updated' }); } catch {}
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add tool session.');
    }
  };

  const handleInlineChange = (id, field, value) => {
    setSessions(prev => prev.map(s => (s._id === id ? { ...s, [field]: value } : s)));
  };

  const handleUpdate = async (session) => {
    try {
      JSON.parse(session.sessionData);
    } catch {
      alert(`Invalid JSON in ${session.productName}`);
      return;
    }
    try {
      await api.put(`/admin/tool-sessions/${session._id}`, {
        redirectUrl: session.redirectUrl,
        dataType: session.dataType,
        sessionData: session.sessionData
      });
      alert(`Updated ${session.productName} & encrypted at rest!`);
      try { new BroadcastChannel('toolsbar_sync').postMessage({ type: 'tool_session_updated' }); } catch {}
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Update failed.');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete ${name}?`)) return;
    await api.delete(`/admin/tool-sessions/${id}`);
    try { new BroadcastChannel('toolsbar_sync').postMessage({ type: 'tool_session_updated' }); } catch {}
    load();
  };

  const toggleProduct = (id) => {
    setForm(prev => ({
      ...prev,
      linkedProducts: prev.linkedProducts.includes(id)
        ? prev.linkedProducts.filter(x => x !== id)
        : [...prev.linkedProducts, id]
    }));
  };

  return (
    <AdminLayout title="Cookies Update Panel" breadcrumb="Extension & Tools / Cookies Update Panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>
          Manage Cookies & LocalStorage sessions pushed to the ToolsBar Chrome Extension (AES-256-GCM encrypted in MongoDB).
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link to="/admin/extension" className="btn btn-outline btn-sm"><Puzzle size={14} /> Chrome Extension</Link>
          <Link to="/members-dashboard" className="btn btn-dark btn-sm"><ExternalLink size={14} /> Members Dashboard</Link>
        </div>
      </div>

      <div className="grid-cards-2" style={{ gridTemplateColumns: 'minmax(min(100%, 320px), 360px) 1fr', alignItems: 'start' }}>
        {/* Left Column: Search + Add New Tool Session */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="saas-card" style={{ padding: '18px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>Search Products</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                className="input"
                placeholder="Enter product name..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && load()}
              />
              <button onClick={load} className="btn btn-primary btn-sm"><Search size={14} /></button>
            </div>
          </div>

          <div className="saas-card" style={{ padding: '18px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} color="#7c3aed" /> Add New Tool Session
            </h3>
            <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input className="input" required placeholder="Product Key (e.g. CHATGPT_SERVER_1)" value={form.productName} onChange={e => setForm({ ...form, productName: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '8px' }}>
                <input className="input" placeholder="Display Name (e.g. ChatGPT)" value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} />
                <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="AI">AI</option>
                  <option value="SEO">SEO</option>
                  <option value="Design">Design</option>
                  <option value="Video">Video</option>
                  <option value="Writing">Writing</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <input className="input" required placeholder="Redirect URL (https://...)" value={form.redirectUrl} onChange={e => setForm({ ...form, redirectUrl: e.target.value })} />
              <select className="input" value={form.dataType} onChange={e => setForm({ ...form, dataType: e.target.value })}>
                <option value="Cookies">Cookies</option>
                <option value="LocalStorage">LocalStorage</option>
              </select>
              <textarea
                className="input"
                rows={4}
                required
                style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '12px' }}
                placeholder='[{"name":"...","value":"..."}]'
                value={form.sessionData}
                onChange={e => setForm({ ...form, sessionData: e.target.value })}
              />
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', marginBottom: '4px' }}>UNLOCKED BY CRM PLANS (EMPTY = ALL)</div>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '8px', maxHeight: '100px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {products.map(p => (
                    <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}>
                      <input type="checkbox" checked={form.linkedProducts.includes(p._id)} onChange={() => toggleProduct(p._id)} />
                      <span>{p.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" className="btn btn-primary">Add Tool Session</button>
            </form>
          </div>
        </div>

        {/* Right Column: Product List Table */}
        <div className="saas-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '15px' }}>Product Session List ({sessions.length})</strong>
            <button onClick={load} className="btn btn-outline btn-sm"><RefreshCw size={13} /></button>
          </div>
          <div className="table-wrap">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Redirect URL</th>
                  <th>Type</th>
                  <th>Session Data (JSON)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '28px' }}>Loading sessions...</td></tr>
                ) : sessions.map(s => (
                  <tr key={s._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.productName}</div>
                      <span className="pill pill-purple">{s.category}</span>
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ minWidth: '180px', fontSize: '12px' }}
                        value={s.redirectUrl}
                        onChange={e => handleInlineChange(s._id, 'redirectUrl', e.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        className="input"
                        style={{ width: '125px', fontSize: '12px' }}
                        value={s.dataType}
                        onChange={e => handleInlineChange(s._id, 'dataType', e.target.value)}
                      >
                        <option value="Cookies">Cookies</option>
                        <option value="LocalStorage">LocalStorage</option>
                      </select>
                    </td>
                    <td>
                      <textarea
                        className="input"
                        rows={2}
                        style={{ minWidth: '220px', fontFamily: 'JetBrains Mono, monospace', fontSize: '11.5px' }}
                        value={s.sessionData}
                        onChange={e => handleInlineChange(s._id, 'sessionData', e.target.value)}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={() => handleUpdate(s)} className="btn btn-primary btn-sm" title="Save Update">
                          <Save size={13} />
                        </button>
                        <button onClick={() => handleDelete(s._id, s.productName)} className="btn btn-danger-soft btn-sm" title="Delete">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && sessions.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '28px', color: '#9ca3af' }}>No tool sessions added yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
