import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Plus, Trash2, Tag, X } from 'lucide-react';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ code: '', description: '', discountType: 'PERCENT', discountValue: 20, maxUses: 100 });

  const load = async () => {
    const res = await api.get('/admin/coupons');
    setCoupons(res.data.coupons || []);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', form);
      setModalOpen(false);
      setForm({ code: '', description: '', discountType: 'PERCENT', discountValue: 20, maxUses: 100 });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create coupon.');
    }
  };

  const toggle = async (id) => {
    await api.patch(`/admin/coupons/${id}/toggle`);
    load();
  };

  const remove = async (id) => {
    await api.delete(`/admin/coupons/${id}`);
    load();
  };

  return (
    <AdminLayout title="Coupons & Promo Codes" breadcrumb="Products / Coupons">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Create promotional discount codes for checkout.</p>
        <button onClick={() => setModalOpen(true)} className="btn btn-primary"><Plus size={15} /> Create Coupon</button>
      </div>

      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Usage</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map(c => (
              <tr key={c._id}>
                <td>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '14px', color: '#7c3aed' }}>{c.code}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{c.description}</div>
                </td>
                <td style={{ fontWeight: 700 }}>
                  {c.discountType === 'PERCENT' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                </td>
                <td>{c.usedCount} / {c.maxUses === 0 ? '∞' : c.maxUses}</td>
                <td>
                  <button onClick={() => toggle(c._id)} className={`pill ${c.isActive ? 'pill-green' : 'pill-gray'}`} style={{ cursor: 'pointer' }}>
                    {c.isActive ? 'Active' : 'Disabled'}
                  </button>
                </td>
                <td>
                  <button onClick={() => remove(c._id)} className="btn btn-danger-soft btn-sm"><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '440px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>New Promo Coupon</h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="input" required placeholder="Code (e.g. LAUNCH25)" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select className="input" value={form.discountType} onChange={e => setForm({ ...form, discountType: e.target.value })}>
                  <option value="PERCENT">Percentage (%)</option>
                  <option value="FIXED">Fixed Amount</option>
                </select>
                <input className="input" type="number" required value={form.discountValue} onChange={e => setForm({ ...form, discountValue: e.target.value })} />
              </div>
              <input className="input" type="number" placeholder="Max Uses (0 = Unlimited)" value={form.maxUses} onChange={e => setForm({ ...form, maxUses: e.target.value })} />
              <input className="input" placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <button type="submit" className="btn btn-primary">Create Coupon</button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
