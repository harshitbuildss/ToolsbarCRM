import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Folder, FileText, Link2, Video, Cpu, Plus, Trash2, Lock, X, ExternalLink } from 'lucide-react';

const TYPES = ['ALL', 'FOLDER', 'FILE', 'PAGE', 'LINK', 'VIDEO', 'INTEGRATION'];

export default function AdminResources() {
  const [resources, setResources] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', resourceType: 'LINK', category: 'General', payload: '', fileSizeLabel: ''
  });

  const load = async () => {
    const res = await api.get('/admin/resources');
    setResources(res.data.resources || []);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/resources', form);
      setModalOpen(false);
      setForm({ title: '', description: '', resourceType: 'LINK', category: 'General', payload: '', fileSizeLabel: '' });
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

  const filtered = activeTab === 'ALL' ? resources : resources.filter(r => r.resourceType === activeTab);
  const topFolders = resources.slice(0, 3);

  const iconForType = (t) => {
    if (t === 'FOLDER') return <Folder size={18} color="#7c3aed" />;
    if (t === 'FILE') return <FileText size={18} color="#3b82f6" />;
    if (t === 'VIDEO') return <Video size={18} color="#ec4899" />;
    if (t === 'INTEGRATION') return <Cpu size={18} color="#10b981" />;
    return <Link2 size={18} color="#6366f1" />;
  };

  return (
    <AdminLayout title="Protect Content Vault" breadcrumb="Protect Content / Folders, Files, Pages & Links">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Gate URLs, downloadable files, videos, and pages behind active membership plans.</p>
        <button onClick={() => setModalOpen(true)} className="btn btn-primary"><Plus size={15} /> Protect New Resource</button>
      </div>

      {/* Cloud Dock Style Highlight Cards */}
      {topFolders.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          {topFolders.map((item, idx) => (
            <div
              key={item._id}
              className="saas-card"
              style={{
                padding: '20px',
                background: idx === 0 ? 'linear-gradient(135deg, #2e1065 0%, #4c1d95 100%)' : '#ffffff',
                color: idx === 0 ? '#ffffff' : '#111827'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{
                  width: '38px', height: '38px', borderRadius: '10px',
                  background: idx === 0 ? 'rgba(255,255,255,0.15)' : '#f5f3ff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {iconForType(item.resourceType)}
                </div>
                <span className="pill" style={{ background: idx === 0 ? 'rgba(255,255,255,0.18)' : '#f3f4f6', color: idx === 0 ? '#fff' : '#374151', border: 'none' }}>
                  <Lock size={11} /> {item.resourceType}
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '4px' }}>{item.title}</div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>{item.fileSizeLabel || item.category} • {item.accessCount || 0} views</div>
            </div>
          ))}
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {TYPES.map(t => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`btn btn-sm ${activeTab === t ? 'btn-dark' : 'btn-outline'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Resources Table */}
      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <table className="saas-table">
          <thead>
            <tr>
              <th>Resource Name</th>
              <th>Type</th>
              <th>Unlocked By Plans</th>
              <th>Accesses</th>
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
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>{r.description}</div>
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
                <td style={{ fontWeight: 600 }}>{r.accessCount || 0}</td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {r.payload?.startsWith('http') && (
                      <a href={r.payload} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><ExternalLink size={13} /></a>
                    )}
                    <button onClick={() => handleDelete(r._id)} className="btn btn-danger-soft btn-sm"><Trash2 size={13} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '500px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Add Protected Content</h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="input" required placeholder="Resource Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select className="input" value={form.resourceType} onChange={e => setForm({ ...form, resourceType: e.target.value })}>
                  <option value="FOLDER">Folder</option>
                  <option value="FILE">File Download</option>
                  <option value="PAGE">Protected Page</option>
                  <option value="LINK">Protected Link</option>
                  <option value="VIDEO">Video</option>
                  <option value="INTEGRATION">Integration</option>
                </select>
                <input className="input" placeholder="Category / Size (e.g. 1.2 GB)" value={form.fileSizeLabel} onChange={e => setForm({ ...form, fileSizeLabel: e.target.value })} />
              </div>
              <input className="input" placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <textarea className="input" rows={3} required placeholder="Protected URL, File Path, or Content Payload..." value={form.payload} onChange={e => setForm({ ...form, payload: e.target.value })} />
              <button type="submit" className="btn btn-primary">Save Resource</button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
