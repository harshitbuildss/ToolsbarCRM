import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Plus, Trash2, Edit2, X, Check, Layers } from 'lucide-react';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);

  const [form, setForm] = useState({
    title: '', slug: '', description: '', category: 'Membership',
    price: 399, retailPrice: 0, currency: 'INR', billingType: 'RECURRING', billingInterval: 'MONTH',
    trialDays: 0, featuresText: '', protectedResources: [],
    isBundle: false, bundledProducts: [], isPopular: false,
    showOnLanding: true, displayType: 'PACKAGE',
    paymentLink: '', customQrCodeUrl: ''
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

  const openCreate = (asBundle = false) => {
    setEditId(null);
    setForm({
      title: '', slug: '', description: '', category: asBundle ? 'Bundle Package' : 'Membership',
      price: asBundle ? 999 : 399, retailPrice: 0, currency: 'INR', billingType: 'RECURRING', billingInterval: 'MONTH',
      trialDays: 0, featuresText: '', protectedResources: [],
      isBundle: asBundle, bundledProducts: [], isPopular: false,
      showOnLanding: true, displayType: 'PACKAGE',
      paymentLink: '', customQrCodeUrl: ''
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
      retailPrice: p.retailPrice || 0,
      currency: p.currency || 'INR',
      billingType: p.billingType || 'RECURRING',
      billingInterval: p.billingInterval || 'MONTH',
      trialDays: p.trialDays || 0,
      featuresText: (p.features || []).join('\n'),
      protectedResources: (p.protectedResources || []).map(r => r._id || r),
      isBundle: Boolean(p.isBundle),
      bundledProducts: (p.bundledProducts || []).map(bp => bp._id || bp),
      isPopular: Boolean(p.isPopular),
      showOnLanding: p.showOnLanding !== false,
      displayType: p.displayType || 'PACKAGE',
      paymentLink: p.paymentLink || '',
      customQrCodeUrl: p.customQrCodeUrl || ''
    });
    setModalOpen(true);
  };

  const toggleLandingVisibility = async (p) => {
    try {
      await api.put(`/admin/products/${p._id}`, { showOnLanding: p.showOnLanding === false });
      load();
      try { new BroadcastChannel('toolsbar_sync').postMessage('products_updated'); } catch {}
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update landing page visibility.');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      retailPrice: Number(form.retailPrice) || 0,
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
      try { new BroadcastChannel('toolsbar_sync').postMessage('products_updated'); } catch {}
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save product.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await api.delete(`/admin/products/${id}`);
    load();
    try { new BroadcastChannel('toolsbar_sync').postMessage('products_updated'); } catch {}
  };

  const toggleRes = (id) => {
    setForm(prev => ({
      ...prev,
      protectedResources: prev.protectedResources.includes(id)
        ? prev.protectedResources.filter(x => x !== id)
        : [...prev.protectedResources, id]
    }));
  };

  const toggleBundledProduct = (id) => {
    setForm(prev => ({
      ...prev,
      bundledProducts: prev.bundledProducts.includes(id)
        ? prev.bundledProducts.filter(x => x !== id)
        : [...prev.bundledProducts, id]
    }));
  };

  const singleProducts = products.filter(p => !p.isBundle && p._id !== editId);

  return (
    <AdminLayout title="Products & Bundle Packages" breadcrumb="Products / Manage Products & Bundles">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Create individual membership products or combine multiple products into Bundle Packages.</p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => openCreate(true)} className="btn btn-outline"><Layers size={15} color="#7c3aed" /> Create Bundle Package</button>
          <button onClick={() => openCreate(false)} className="btn btn-primary"><Plus size={15} /> Add New Product</button>
        </div>
      </div>

      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Product / Bundle</th>
              <th>Pricing</th>
              <th>Landing Page</th>
              <th>Includes (Content / Bundled)</th>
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
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {p.title}
                    {p.isBundle && <span className="pill pill-purple">Bundle</span>}
                    {p.isPopular && <span className="pill pill-amber">Popular</span>}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>/{p.slug} • {p.category}</div>
                </td>
                <td style={{ fontWeight: 700 }}>
                  {p.price} {p.currency} <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 500 }}>/{p.billingInterval}</span>
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => toggleLandingVisibility(p)}
                    className={`pill ${p.showOnLanding !== false ? 'pill-green' : 'pill-gray'}`}
                    style={{ border: 'none', cursor: 'pointer', fontWeight: 700 }}
                    title="Click to toggle visibility on toolsbar.in landing page"
                  >
                    {p.showOnLanding !== false ? `Live (${p.displayType || 'PACKAGE'})` : 'Hidden'}
                  </button>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {(p.bundledProducts || []).map(bp => (
                      <span key={bp._id} className="pill pill-purple">📦 {bp.title}</span>
                    ))}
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
        </table></div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '600px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '18px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>
                {editId ? 'Edit Product' : form.isBundle ? 'Create Bundle Package' : 'Add New Product'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="input" required placeholder="Title (e.g. Master's Pack)" value={form.title} onChange={e => {
                  const title = e.target.value;
                  const slug = editId ? form.slug : title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                  setForm({ ...form, title, slug });
                }} />
                <input className="input" required placeholder="Slug (url-key)" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <input className="input" type="number" step="0.01" required placeholder="Price" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
                <input className="input" type="number" step="0.01" placeholder="Retail Price (optional)" value={form.retailPrice} onChange={e => setForm({ ...form, retailPrice: e.target.value })} />
                <input className="input" placeholder="Category (SEO, AI, Design...)" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', padding: '10px 12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.showOnLanding} onChange={e => setForm({ ...form, showOnLanding: e.target.checked })} />
                  Show on Landing Page (toolsbar.in)
                </label>
                <select className="input" value={form.displayType} onChange={e => setForm({ ...form, displayType: e.target.value })}>
                  <option value="PACKAGE">Display as Pricing Package</option>
                  <option value="TOOL">Display as Tool Card</option>
                  <option value="BOTH">Display as Both Tool &amp; Package</option>
                </select>
              </div>

              <input className="input" placeholder="Short description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <textarea className="input" rows={2} placeholder="Features (one per line)" value={form.featuresText} onChange={e => setForm({ ...form, featuresText: e.target.value })} />

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                <input type="checkbox" checked={form.isBundle} onChange={e => setForm({ ...form, isBundle: e.target.checked })} />
                This is a Bundle Package (combines multiple existing products)
              </label>

              {form.isBundle && (
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#7c3aed', marginBottom: '6px' }}>SELECT PRODUCTS TO INCLUDE IN BUNDLE</div>
                  <div style={{ border: '1px solid #ddd6fe', background: '#faf5ff', borderRadius: '10px', padding: '10px', maxHeight: '130px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {singleProducts.map(sp => (
                      <label key={sp._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={form.bundledProducts.includes(sp._id)} onChange={() => toggleBundledProduct(sp._id)} />
                        <span><strong>{sp.title}</strong> ({sp.price} {sp.currency})</span>
                      </label>
                    ))}
                    {singleProducts.length === 0 && <div style={{ fontSize: '12px', color: '#6b7280' }}>No individual products available yet.</div>}
                  </div>
                </div>
              )}

              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', marginBottom: '6px' }}>ASSIGN PROTECTED PAGES & RESOURCES</div>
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  className="input"
                  placeholder="Custom Payment Link (https://...)"
                  value={form.paymentLink}
                  onChange={e => setForm({ ...form, paymentLink: e.target.value })}
                />
                <input
                  className="input"
                  placeholder="Optional Item QR Image URL (falls back to Universal QR)"
                  value={form.customQrCodeUrl}
                  onChange={e => setForm({ ...form, customQrCodeUrl: e.target.value })}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                <input type="checkbox" checked={form.isPopular} onChange={e => setForm({ ...form, isPopular: e.target.checked })} />
                Mark as Popular / Featured Plan
              </label>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '6px' }}>
                <Check size={15} /> Save {form.isBundle ? 'Bundle Package' : 'Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
