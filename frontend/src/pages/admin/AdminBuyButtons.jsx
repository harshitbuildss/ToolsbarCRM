import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Plus, Copy, Trash2, ExternalLink, X, Code } from 'lucide-react';

export default function AdminBuyButtons() {
  const [buttons, setButtons] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [embedModal, setEmbedModal] = useState(null);
  const [form, setForm] = useState({
    title: '', productId: '', buttonText: 'Buy Now', bgColor: '#7c3aed', textColor: '#ffffff', borderRadius: 10, successUrl: '/portal', allowCoupons: true
  });

  const load = async () => {
    const [bRes, pRes] = await Promise.all([
      api.get('/admin/buy-buttons'),
      api.get('/admin/products')
    ]);
    setButtons(bRes.data.buttons || []);
    setProducts(pRes.data.products || []);
    if (pRes.data.products?.length > 0 && !form.productId) {
      setForm(f => ({ ...f, productId: pRes.data.products[0]._id }));
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/buy-buttons', form);
      setModalOpen(false);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create button.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this BuyNow button?')) return;
    await api.delete(`/admin/buy-buttons/${id}`);
    load();
  };

  const origin = window.location.origin;

  const getHtmlSnippet = (b) =>
    `<a href="${origin}/buy/${b.buttonId}" target="_blank" style="display:inline-block;padding:12px 24px;background:${b.bgColor};color:${b.textColor};border-radius:${b.borderRadius}px;font-family:sans-serif;font-weight:700;text-decoration:none;">${b.buttonText}</a>`;

  return (
    <AdminLayout title="BuyNow Buttons" breadcrumb="Products & Store / BuyNow Buttons">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Generate embeddable BuyNow buttons and direct checkout links for WordPress, custom websites, or any app.</p>
        <button onClick={() => setModalOpen(true)} className="btn btn-primary"><Plus size={15} /> Create BuyNow Button</button>
      </div>

      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Button Title</th>
              <th>Product / Bundle</th>
              <th>Preview</th>
              <th>Clicks</th>
              <th>Embed / Link</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {buttons.map(b => (
              <tr key={b._id}>
                <td>
                  <div style={{ fontWeight: 700 }}>{b.title}</div>
                  <div style={{ fontSize: '11.5px', fontFamily: 'monospace', color: '#6b7280' }}>{b.buttonId}</div>
                </td>
                <td>
                  <strong>{b.product?.title}</strong>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{b.product?.price} {b.product?.currency} / {b.product?.billingInterval}</div>
                </td>
                <td>
                  <span style={{
                    display: 'inline-block', padding: '7px 14px',
                    background: b.bgColor, color: b.textColor,
                    borderRadius: `${b.borderRadius}px`, fontSize: '12.5px', fontWeight: 700
                  }}>
                    {b.buttonText}
                  </span>
                </td>
                <td style={{ fontWeight: 700 }}>{b.clicks || 0}</td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => { navigator.clipboard.writeText(`${origin}/buy/${b.buttonId}`); alert('Checkout link copied!'); }}>
                      <Copy size={12} /> Copy URL
                    </button>
                    <button className="btn btn-dark btn-sm" onClick={() => setEmbedModal(b)}>
                      <Code size={12} /> Embed HTML
                    </button>
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <a href={`/buy/${b.buttonId}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><ExternalLink size={12} /></a>
                    <button onClick={() => handleDelete(b._id)} className="btn btn-danger-soft btn-sm"><Trash2 size={12} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {buttons.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#9ca3af' }}>No BuyNow buttons created yet.</td></tr>
            )}
          </tbody>
        </table></div>
      </div>

      {/* Create Modal */}
      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '500px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Create BuyNow Button</h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="input" required placeholder="Internal Title (e.g. WordPress Pricing CTA)" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              <select className="input" value={form.productId} onChange={e => setForm({ ...form, productId: e.target.value })}>
                {products.map(p => <option key={p._id} value={p._id}>{p.title} ({p.price} {p.currency})</option>)}
              </select>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 100px', gap: '10px' }}>
                <input className="input" placeholder="Button Label" value={form.buttonText} onChange={e => setForm({ ...form, buttonText: e.target.value })} />
                <input className="input" type="color" value={form.bgColor} onChange={e => setForm({ ...form, bgColor: e.target.value })} title="Button Color" />
                <input className="input" type="number" value={form.borderRadius} onChange={e => setForm({ ...form, borderRadius: e.target.value })} title="Border Radius px" />
              </div>
              <input className="input" placeholder="Success Redirect URL (e.g. /portal)" value={form.successUrl} onChange={e => setForm({ ...form, successUrl: e.target.value })} />
              <button type="submit" className="btn btn-primary">Generate BuyNow Button</button>
            </form>
          </div>
        </div>
      )}

      {/* Embed HTML Modal */}
      {embedModal && (
        <div className="modal-backdrop" onClick={() => setEmbedModal(null)}>
          <div className="saas-card" style={{ width: '100%', maxWidth: '560px', padding: '24px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Embed Code: {embedModal.title}</h3>
              <button onClick={() => setEmbedModal(null)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '10px' }}>Paste this into WordPress (Custom HTML block), Webflow, or any custom website:</p>
            <textarea className="input" rows={4} readOnly style={{ fontFamily: 'monospace', fontSize: '12px' }} value={getHtmlSnippet(embedModal)} />
            <button className="btn btn-primary" style={{ marginTop: '12px', width: '100%' }} onClick={() => { navigator.clipboard.writeText(getHtmlSnippet(embedModal)); alert('HTML Copied!'); }}>
              <Copy size={14} /> Copy Embed Snippet
            </button>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
