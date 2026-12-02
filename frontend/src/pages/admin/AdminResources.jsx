import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Folder, FileText, Link2, Video, Cpu, Plus, Trash2, Lock, X, ExternalLink, Search } from 'lucide-react';

const TYPES = ['ALL', 'PAGE', 'FOLDER', 'FILE', 'LINK', 'VIDEO', 'INTEGRATION'];

export default function AdminResources() {
  const [resources, setResources] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '', slug: '', description: '', resourceType: 'PAGE', category: 'General', payload: '', fileSizeLabel: '', linkedProductIds: []
  });

  const load = async () => {
    const [rRes, pRes] = await Promise.all([
      api.get('/admin/resources'),
      api.get('/admin/products')
    ]);
    setResources(rRes.data.resources || []);
    setProducts(pRes.data.products || []);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/resources', form);
      setModalOpen(false);
      setForm({ title: '', slug: '', description: '', resourceType: 'PAGE', category: 'General', payload: '', fileSizeLabel: '', linkedProductIds: [] });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create resource.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this protected resource?')) return;
    await api.delete(`/admin/resources/${id}`);
    load();
  };

  const toggleProductLink = (id) => {
    setForm(prev => ({
      ...prev,
      linkedProductIds: prev.linkedProductIds.includes(id)
        ? prev.linkedProductIds.filter(x => x !== id)
        : [...prev.linkedProductIds, id]
    }));
  };

  const filtered = resources.filter(r => {
    if (activeTab !== 'ALL' && r.resourceType !== activeTab) return false;
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !(r.slug || '').toLowerCase().includes(search.toLowerCase())) return false;
    if (productFilter && !(r.linkedPlans || []).some(lp => String(lp._id) === productFilter)) return false;
    return true;
  });

  const iconForType = (t) => {
    if (t === 'FOLDER') return <Folder size={18} color="#7c3aed" />;
    if (t === 'FILE') return <FileText size={18} color="#3b82f6" />;
    if (t === 'VIDEO') return <Video size={18} color="#ec4899" />;
    if (t === 'INTEGRATION') return <Cpu size={18} color="#10b981" />;
    return <Link2 size={18} color="#6366f1" />;
  };

  return (
    <AdminLayout title="Protect Content & Product Pages" breadcrumb="Protect Content / Folders, Files, Pages & Links">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Create gated Product Pages (`/p/slug`), Links, Files, Videos, and assign which Products unlock them.</p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => { setForm(f => ({ ...f, resourceType: 'PAGE' })); setModalOpen(true); }} className="btn btn-primary">
            <Plus size={15} /> Create Product Page / Resource
          </button>
        </div>
      </div>

      {/* Filter Tabs + Search + Product Filter (aMember Pro style) */}
      <div className="saas-card" style={{ padding: '14px 18px', marginBottom: '18px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {TYPES.map(t => (
            <button key={t} onClick={() => setActiveTab(t)} className={`btn btn-sm ${activeTab === t ? 'btn-dark' : 'btn-outline'}`}>
              {t}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '210px' }}>
            <Search size={14} color="#9ca3af" style={{ position: 'absolute', left: '10px', top: '10px' }} />
            <input className="input" style={{ paddingLeft: '30px' }} placeholder="Title or /slug..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="input" style={{ width: '200px' }} value={productFilter} onChange={e => setProductFilter(e.target.value)}>
            <option value="">— Filter by Product —</option>
            {products.map(p => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>
        </div>
      </div>

      {/* Resources Table */}
      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Title / Path</th>
              <th>Type</th>
              <th>Unlocked By Products</th>
              <th>Link</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(r => (
              <tr key={r._id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {iconForType(r.resourceType)}
                    <div>
                      <div style={{ fontWeight: 700 }}>{r.title}</div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {r.slug ? `/p/${r.slug}` : r.description}
                      </div>
                    </div>
                  </div>
                </td>
                <td><span className="pill pill-purple">{r.resourceType}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {(r.linkedPlans || []).map(lp => (
                      <span key={lp._id} className="pill pill-green">{lp.title}</span>
                    ))}
                    {(!r.linkedPlans || r.linkedPlans.length === 0) && (
                      <span className="pill pill-amber">Unassigned</span>
                    )}
                  </div>
                </td>
                <td>
                  {r.resourceType === 'PAGE' && r.slug ? (
                    <a href={`/p/${r.slug}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                      <ExternalLink size={12} /> /p/{r.slug}
                    </a>
                  ) : (
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>{r.accessCount || 0} views</span>
                  )}
                </td>
                <td>
                  <button onClick={() => handleDelete(r._id)} className="btn btn-danger-soft btn-sm"><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '28px', color: '#9ca3af' }}>No protected content matches your filter.</td></tr>
            )}
          </tbody>
        </table></div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '580px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Create Protected Page / Resource</h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="input" required placeholder="Title (e.g. ChatGPT Pro Guide)" value={form.title} onChange={e => {
                  const title = e.target.value;
                  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                  setForm({ ...form, title, slug });
                }} />
                <select className="input" value={form.resourceType} onChange={e => setForm({ ...form, resourceType: e.target.value })}>
                  <option value="PAGE">Product Page (/p/slug)</option>
                  <option value="LINK">Protected Link</option>
                  <option value="FOLDER">Folder</option>
                  <option value="FILE">File Download</option>
                  <option value="VIDEO">Video</option>
                  <option value="INTEGRATION">Integration</option>
                </select>
              </div>

              {form.resourceType === 'PAGE' && (
                <input className="input" placeholder="Page Slug (e.g. chatgpt-pro-access)" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} />
              )}

              <input className="input" placeholder="Short description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />

              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', marginBottom: '4px' }}>
                  {form.resourceType === 'PAGE' ? 'PROTECTED PAGE CONTENT (HTML / TEXT — ENCRYPTED AT REST)' : 'PROTECTED URL / PAYLOAD (ENCRYPTED AT REST)'}
                </div>
                <textarea className="input" rows={4} required placeholder={form.resourceType === 'PAGE' ? '<h2>Welcome Member!</h2><p>Your private instructions or embed...</p>' : 'https://...'} value={form.payload} onChange={e => setForm({ ...form, payload: e.target.value })} />
              </div>

              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', marginBottom: '6px' }}>GRANT ACCESS TO PRODUCTS / BUNDLES</div>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '10px', maxHeight: '120px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {products.map(p => (
                    <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={form.linkedProductIds.includes(p._id)} onChange={() => toggleProductLink(p._id)} />
                      <span>{p.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-primary">Save & Encrypt Resource</button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
