import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Folder, FileText, Link2, Video, Cpu, Plus, Trash2, Edit2, X, ExternalLink, Search } from 'lucide-react';

const TYPES = ['ALL', 'PAGE', 'FOLDER', 'FILE', 'LINK', 'VIDEO', 'INTEGRATION'];

const EMPTY_FORM = {
  title: '',
  slug: '',
  description: '',
  resourceType: 'PAGE',
  category: 'General',
  payload: '',
  fileSizeLabel: '',
  hideFromDashboard: false,
  displayInsideLayout: true,
  template: 'saas-card',
  isFreeAccess: false,
  noAccessUrl: '',
  linkedProductIds: []
};

export default function AdminResources() {
  const [resources, setResources] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = async () => {
    const [rRes, pRes] = await Promise.all([
      api.get('/admin/resources'),
      api.get('/admin/products')
    ]);
    setResources(rRes.data.resources || []);
    setProducts(pRes.data.products || []);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditId(r._id);
    setForm({
      title: r.title || '',
      slug: r.slug || '',
      description: r.description || '',
      resourceType: r.resourceType || 'PAGE',
      category: r.category || 'General',
      payload: r.payload || '',
      fileSizeLabel: r.fileSizeLabel || '',
      hideFromDashboard: Boolean(r.hideFromDashboard),
      displayInsideLayout: r.displayInsideLayout !== false,
      template: r.template || 'saas-card',
      isFreeAccess: Boolean(r.isFreeAccess),
      noAccessUrl: r.noAccessUrl || '',
      linkedProductIds: (r.linkedPlans || []).map(lp => lp._id)
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/admin/resources/${editId}`, form);
      } else {
        await api.post('/admin/resources', form);
      }
      setModalOpen(false);
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save resource.');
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

  const permalink = `${window.location.origin}/p/${form.slug || 'page-path'}`;

  return (
    <AdminLayout title="Protect Content & Product Pages" breadcrumb="Protect Content / Folders, Files, Pages & Links">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Full aMember-style Page & Content Protection: custom HTML pages, layouts, templates, free/paid rules, and No Access redirects.</p>
        <button onClick={openCreate} className="btn btn-primary">
          <Plus size={15} /> Create Product Page / Resource
        </button>
      </div>

      {/* Filter Tabs + Search + Product Filter */}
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
        <div className="table-wrap">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Title / Path</th>
                <th>Type</th>
                <th>Access Permissions</th>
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
                        <div style={{ fontWeight: 700 }}>
                          {r.title}
                          {r.hideFromDashboard && <span className="pill pill-gray" style={{ marginLeft: '6px' }}>Hidden</span>}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>
                          {r.slug ? `/p/${r.slug}` : r.description}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span className="pill pill-purple">{r.resourceType}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {r.isFreeAccess ? (
                        <span className="pill pill-blue">Free Access</span>
                      ) : (r.linkedPlans || []).length > 0 ? (
                        r.linkedPlans.map(lp => <span key={lp._id} className="pill pill-green">{lp.title}</span>)
                      ) : (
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
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => openEdit(r)} className="btn btn-outline btn-sm" title="Edit"><Edit2 size={13} /></button>
                      <button onClick={() => handleDelete(r._id)} className="btn btn-danger-soft btn-sm" title="Delete"><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '28px', color: '#9ca3af' }}>No protected content matches your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full aMember Pro Page / Resource Editor Modal */}
      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '720px', padding: '24px', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #e5e7eb', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>
                {editId ? `Edit ${form.resourceType}: ${form.title}` : 'Create Protected Page / Resource'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>* Title</label>
                  <input className="input" required placeholder="e.g. UberSuggest" value={form.title} onChange={e => {
                    const title = e.target.value;
                    const slug = editId ? form.slug : title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                    setForm({ ...form, title, slug });
                  }} />
                </div>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Type</label>
                  <select className="input" value={form.resourceType} onChange={e => setForm({ ...form, resourceType: e.target.value })}>
                    <option value="PAGE">Product Page</option>
                    <option value="LINK">Protected Link</option>
                    <option value="FOLDER">Folder</option>
                    <option value="FILE">File Download</option>
                    <option value="VIDEO">Video</option>
                    <option value="INTEGRATION">Integration</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Description</label>
                <input className="input" placeholder="Optional short description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>

              {form.resourceType === 'PAGE' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', alignItems: 'end' }}>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Path (URL Slug)</label>
                    <input className="input" placeholder="ubersuggest" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} />
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7280', background: '#f9fafb', padding: '9px 12px', borderRadius: '8px', border: '1px solid #e5e7eb', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <strong>Permalink:</strong> {permalink}
                  </div>
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', flexWrap: 'wrap', gap: '8px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151' }}>
                    {form.resourceType === 'PAGE' ? 'Page HTML / Content (Encrypted at Rest)' : 'Protected URL / Payload (Encrypted at Rest)'}
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {form.resourceType === 'PAGE' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          const key = (form.slug || form.title || 'TOOL_SERVER_1').toUpperCase().replace(/[^A-Z0-9]+/g, '_');
                          const tpl = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ToolsBar - ${form.title || 'Tool Access'}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:'Segoe UI',system-ui,sans-serif}
    body{min-height:100vh;background:#070709;color:#f4f4f5;display:flex;align-items:center;justify-content:center;padding:24px}
    .card{max-width:720px;width:100%;background:#111116;border:1px solid #27272a;border-radius:18px;padding:36px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4)}
    h1{font-size:28px;font-weight:800;margin-bottom:10px}
    p{color:#a1a1aa;font-size:15px;margin-bottom:24px}
    .access_btn{background:linear-gradient(135deg,#7c3aed,#6366f1);color:#fff;border:none;border-radius:12px;padding:15px 36px;font-size:16px;font-weight:700;cursor:pointer;text-transform:uppercase;transition:transform .2s}
    .access_btn:hover:not(:disabled){transform:scale(1.04)}
    .access_btn.loading{opacity:.7;cursor:wait}
    .access_btn.completed{background:linear-gradient(135deg,#10b981,#059669)}
    .access_btn.failed{background:#ef4444}
    .steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;text-align:left;margin:20px 0}
    .step{background:#18181f;border:1px solid #27272a;padding:14px;border-radius:12px;font-size:13px}
    .dl{display:inline-block;margin-top:14px;background:#7c3aed;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700}
  </style>
</head>
<body>
  <div id="ext-notice" class="card" style="display:none">
    <h1>Install ToolsBar Extension</h1>
    <p>Install the official ToolsBar Chrome Extension to launch <strong>${form.title || 'this tool'}</strong>.</p>
    <div class="steps">
      <div class="step"><strong>1. Download</strong><br/>Get the ToolsBar Extension ZIP from your dashboard.</div>
      <div class="step"><strong>2. Developer Mode</strong><br/>Enable Developer Mode in chrome://extensions.</div>
      <div class="step"><strong>3. Load Unpacked</strong><br/>Extract and load the ToolsBar extension folder.</div>
    </div>
    <a class="dl" href="/download-extension" target="_top">Download ToolsBar Extension</a>
    <p style="margin-top:16px;font-size:12px">Need help? Contact <a href="mailto:connectoolsbar@gmail.com" style="color:#a78bfa">connectoolsbar@gmail.com</a></p>
  </div>
  <div id="ext-active" class="card" style="display:none">
    <h1>${form.title || 'Tool Access'}</h1>
    <p>ToolsBar Extension is active. Click below to launch your session.</p>
    <button class="access_btn" data-productname="${key}" data-db="gbs">Access Now</button>
  </div>
  <script>
    function checkExt(){
      var ok = document.body.getAttribute('toolsbar') === 'active';
      document.getElementById('ext-notice').style.display = ok ? 'none' : 'block';
      document.getElementById('ext-active').style.display = ok ? 'block' : 'none';
      return ok;
    }
    if(!checkExt()){
      var id = setInterval(function(){ if(checkExt()) clearInterval(id); }, 100);
    }
  </script>
</body>
</html>`;
                          setForm(prev => ({ ...prev, payload: tpl }));
                        }}
                      >
                        Insert ToolsBar Access Template
                      </button>
                    )}
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                      <input type="checkbox" checked={form.hideFromDashboard} onChange={e => setForm({ ...form, hideFromDashboard: e.target.checked })} />
                      Hide from Dashboard
                    </label>
                  </div>
                </div>
                <textarea
                  className="input"
                  rows={7}
                  required
                  style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '12.5px' }}
                  placeholder={form.resourceType === 'PAGE' ? '<!DOCTYPE html><html>...</html>' : 'https://...'}
                  value={form.payload}
                  onChange={e => setForm({ ...form, payload: e.target.value })}
                />
              </div>

              {form.resourceType === 'PAGE' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'center', background: '#f9fafb', padding: '12px', borderRadius: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                    <input type="checkbox" checked={form.displayInsideLayout} onChange={e => setForm({ ...form, displayInsideLayout: e.target.checked })} />
                    Display inside layout (header/card)
                  </label>
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Template</label>
                    <select className="input" value={form.template} onChange={e => setForm({ ...form, template: e.target.value })}>
                      <option value="saas-card">layout-saas-card (Default)</option>
                      <option value="full-html">layout-full-html (Raw HTML / Iframe)</option>
                      <option value="minimal">layout-minimal</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151' }}>Access Permissions</label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#7c3aed' }}>
                    <input type="checkbox" checked={form.isFreeAccess} onChange={e => setForm({ ...form, isFreeAccess: e.target.checked })} />
                    Make access free
                  </label>
                </div>
                {!form.isFreeAccess && (
                  <div style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '10px', maxHeight: '120px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {products.map(p => (
                      <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={form.linkedProductIds.includes(p._id)} onChange={() => toggleProductLink(p._id)} />
                        <span>Product: <strong>{p.title}</strong> (from start to expiration)</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>No Access URL (optional redirect)</label>
                  <input className="input" placeholder="Leave empty for default 'No access' page" value={form.noAccessUrl} onChange={e => setForm({ ...form, noAccessUrl: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#374151', display: 'block', marginBottom: '4px' }}>Content Category</label>
                  <input className="input" placeholder="e.g. SEO Tools" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '4px' }}>Save & Encrypt</button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
