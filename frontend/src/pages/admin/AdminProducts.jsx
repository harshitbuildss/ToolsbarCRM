import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Plus, Trash2, Edit2, X, Check } from 'lucide-react';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);

  const [form, setForm] = useState({
    title: '', slug: '', description: '', category: 'Membership',
    price: 399, currency: 'INR', billingType: 'RECURRING', billingInterval: 'MONTH',
    trialDays: 0, featuresText: '', protectedResources: [], isPopular: false
  });

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, rRes] = await Promise.all([
        api.get('/admin/products'),
        api.get('/admin/resources')
      ]);
      setProducts(pRes.data.products || []);
      setResources(rRes.data.resources || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({
      title: '', slug: '', description: '', category: 'Membership',
      price: 399, currency: 'INR', billingType: 'RECURRING', billingInterval: 'MONTH',
      trialDays: 0, featuresText: '', protectedResources: [], isPopular: false
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditId(p._id);
    setForm({
      title: p.title,
      slug: p.slug,
      description: p.description || '',
      category: p.category || 'Membership',
      price: p.price,
      currency: p.currency || 'INR',
      billingType: p.billingType || 'RECURRING',
      billingInterval: p.billingInterval || 'MONTH',
      trialDays: p.trialDays || 0,
      featuresText: (p.features || []).join('\n'),
      protectedResources: (p.protectedResources || []).map(r => r._id || r),
      isPopular: Boolean(p.isPopular)
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      trialDays: Number(form.trialDays),
      features: form.featuresText.split('\n').map(s => s.trim()).filter(Boolean)
    };
    try {
      if (editId) {
        await api.put(`/admin/products/${editId}`, payload);
      } else {
        await api.post('/admin/products', payload);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save product.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await api.delete(`/admin/products/${id}`);
    load();
  };

  const toggleRes = (id) => {
    setForm(prev => ({
      ...prev,
      protectedResources: prev.protectedResources.includes(id)
        ? prev.protectedResources.filter(x => x !== id)
        : [...prev.protectedResources, id]
    }));
  };

  return (
    <AdminLayout title="Manage Products & Plans" breadcrumb="Products / Manage Products">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Create membership tiers, recurring billing cycles, and assign protected resources.</p>
        <button onClick={openCreate} className="btn btn-primary"><Plus size={15} /> New Product</button>
      </div>

      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <table className="saas-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Pricing</th>
              <th>Billing</th>
              <th>Protected Content</th>
              <th>Active Subs</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '32px' }}>Loading products...</td></tr>
            ) : products.map(p => (
              <tr key={p._id}>
                <td>
                  <div style={{ fontWeight: 700 }}>{p.title} {p.isPopular && <span className="pill pill-purple">Popular</span>}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>/{p.slug}</div>
                </td>
                <td style={{ fontWeight: 700 }}>{p.price} {p.currency}</td>
                <td><span className="pill pill-blue">{p.billingInterval}</span></td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {(p.protectedResources || []).map(r => (
                      <span key={r._id} className="pill pill-gray">{r.title}</span>
                    ))}
                  </div>
                </td>
                <td style={{ fontWeight: 700 }}>{p.activeSubscribersCount || 0}</td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => openEdit(p)} className="btn btn-outline btn-sm"><Edit2 size={13} /></button>
                    <button onClick={() => handleDelete(p._id)} className="btn btn-danger-soft btn-sm"><Trash2 size={13} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '580px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '18px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>{editId ? 'Edit Product' : 'Create Product'}</h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="input" required placeholder="Product Title" value={form.title} onChange={e => {
                  const title = e.target.value;
                  const slug = editId ? form.slug : title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                  setForm({ ...form, title, slug });
                }} />
                <input className="input" required placeholder="Slug (url-key)" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <input className="input" type="number" step="0.01" required placeholder="Price" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
                <select className="input" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
                <select className="input" value={form.billingInterval} onChange={e => setForm({ ...form, billingInterval: e.target.value })}>
                  <option value="WEEK">Weekly</option>
                  <option value="MONTH">Monthly</option>
                  <option value="QUARTER">Quarterly</option>
                  <option value="YEAR">Yearly</option>
                  <option value="LIFETIME">Lifetime</option>
                </select>
              </div>

              <input className="input" placeholder="Short description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <textarea className="input" rows={3} placeholder="Features (one per line)" value={form.featuresText} onChange={e => setForm({ ...form, featuresText: e.target.value })} />

              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', marginBottom: '6px' }}>ASSIGN PROTECTED CONTENT</div>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '10px', maxHeight: '130px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {resources.map(r => (
                    <label key={r._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={form.protectedResources.includes(r._id)} onChange={() => toggleRes(r._id)} />
                      <span>{r.title}</span>
                      <span className="pill pill-gray">{r.resourceType}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                <input type="checkbox" checked={form.isPopular} onChange={e => setForm({ ...form, isPopular: e.target.checked })} />
                Mark as Popular / Featured Plan
              </label>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '6px' }}>
                <Check size={15} /> Save Product
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
