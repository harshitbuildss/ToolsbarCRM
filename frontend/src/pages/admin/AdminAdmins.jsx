import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { ShieldAlert, UserPlus, X } from 'lucide-react';

const PERM_LABELS = [
  ['manageUsers', 'Users & CRM'],
  ['manageProducts', 'Products & Bundles'],
  ['manageContent', 'Protect Content & Pages'],
  ['manageOrders', 'Orders & Refunds'],
  ['manageApiKeys', 'SaaS API Keys'],
  ['manageSettings', 'Site Configuration'],
  ['manageAdmins', 'Admin Controls']
];

export default function AdminAdmins() {
  const [admins, setAdmins] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ email: '', name: '', role: 'ADMIN' });

  const load = async () => {
    const res = await api.get('/admin/admins');
    setAdmins(res.data.admins || []);
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/admins', form);
      setModalOpen(false);
      setForm({ email: '', name: '', role: 'ADMIN' });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add admin.');
    }
  };

  const togglePerm = async (admin, key) => {
    const nextPerms = { ...(admin.permissions || {}), [key]: !admin.permissions?.[key] };
    await api.patch(`/admin/admins/${admin._id}`, { permissions: nextPerms });
    load();
  };

  const changeRole = async (admin, role) => {
    try {
      await api.patch(`/admin/admins/${admin._id}`, { role });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update role.');
    }
  };

  return (
    <AdminLayout title="SuperAdmin & Admin Controls" breadcrumb="Admin Controls / Roles & Permissions">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Manage Super Admins, Admins, Support staff, and granular module permissions.</p>
        <button onClick={() => setModalOpen(true)} className="btn btn-primary"><UserPlus size={15} /> Add / Promote Admin</button>
      </div>

      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <table className="saas-table">
          <thead>
            <tr>
              <th>Administrator</th>
              <th>Role</th>
              <th>Module Permissions</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {admins.map(a => (
              <tr key={a._id}>
                <td>
                  <div style={{ fontWeight: 700 }}>{a.name || a.username}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{a.email}</div>
                </td>
                <td>
                  <select className="input" style={{ width: '150px' }} value={a.role} onChange={e => changeRole(a, e.target.value)}>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="SUPPORT">SUPPORT</option>
                  </select>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {PERM_LABELS.map(([key, label]) => {
                      const active = a.role === 'SUPER_ADMIN' || Boolean(a.permissions?.[key]);
                      return (
                        <button
                          key={key}
                          onClick={() => a.role !== 'SUPER_ADMIN' && togglePerm(a, key)}
                          className={`pill ${active ? 'pill-green' : 'pill-gray'}`}
                          style={{ cursor: a.role === 'SUPER_ADMIN' ? 'default' : 'pointer' }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </td>
                <td><span className="pill pill-green">{a.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '440px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Assign Admin Access</h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="input" required type="email" placeholder="Admin Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              <input className="input" placeholder="Full Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                <option value="ADMIN">ADMIN</option>
                <option value="SUPPORT">SUPPORT</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
              <button type="submit" className="btn btn-primary"><ShieldAlert size={14} /> Grant Admin Role</button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
