import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { ShieldAlert, UserPlus, X, KeyRound, Ban, Trash2 } from 'lucide-react';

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
  const [controlAdmin, setControlAdmin] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [blockForm, setBlockForm] = useState({ blockType: 'TEMPORARY', durationHours: 24, reason: '' });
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

  const handleSetPassword = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/users/${controlAdmin._id}/password`, { password: newPassword });
      setNewPassword('');
      alert('Admin password updated!');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update password.');
    }
  };

  const handleBlock = async (action) => {
    try {
      await api.post(`/admin/users/${controlAdmin._id}/block`, { action, ...blockForm });
      setControlAdmin(null);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update block status.');
    }
  };

  const handleDemote = async (adminId) => {
    if (!window.confirm('Demote this admin back to regular customer?')) return;
    try {
      await api.delete(`/admin/admins/${adminId}`);
      setControlAdmin(null);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to demote admin.');
    }
  };

  return (
    <AdminLayout title="SuperAdmin & Admin Controls" breadcrumb="Admin Controls / Roles & Permissions">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Full CRUD over Admins & Support: roles, permissions, passwords, and temporary/permanent account blocking.</p>
        <button onClick={() => setModalOpen(true)} className="btn btn-primary"><UserPlus size={15} /> Add / Promote Admin</button>
      </div>

      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Administrator</th>
                <th>Role</th>
                <th>Module Permissions</th>
                <th>Status</th>
                <th>Controls</th>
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
                  <td>
                    <span className={`pill ${a.status === 'ACTIVE' ? 'pill-green' : 'pill-rose'}`}>
                      {a.status === 'SUSPENDED' ? `BLOCKED (${a.blockType})` : a.status}
                    </span>
                  </td>
                  <td>
                    <button onClick={() => setControlAdmin(a)} className="btn btn-outline btn-sm">
                      Manage / Security
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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

      {/* Admin Security & Password/Block Modal */}
      {controlAdmin && (
        <div className="modal-backdrop" onClick={() => setControlAdmin(null)}>
          <div className="saas-card" style={{ width: '100%', maxWidth: '480px', padding: '24px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Admin Security: {controlAdmin.name || controlAdmin.email}</h3>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>{controlAdmin.email} ({controlAdmin.role})</div>
              </div>
              <button onClick={() => setControlAdmin(null)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>

            <form onSubmit={handleSetPassword} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <input className="input" type="password" minLength={8} required placeholder="Set new password (min 8 chars)" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
              <button type="submit" className="btn btn-dark btn-sm"><KeyRound size={13} /> Set</button>
            </form>

            {controlAdmin.status === 'SUSPENDED' ? (
              <button onClick={() => handleBlock('UNBLOCK')} className="btn btn-primary" style={{ width: '100%', marginBottom: '10px' }}>
                Unblock Administrator
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px', gap: '8px' }}>
                  <select className="input" value={blockForm.blockType} onChange={e => setBlockForm({ ...blockForm, blockType: e.target.value })}>
                    <option value="TEMPORARY">Temporary Block</option>
                    <option value="PERMANENT">Permanent Ban</option>
                  </select>
                  {blockForm.blockType === 'TEMPORARY' && (
                    <input className="input" type="number" min={1} value={blockForm.durationHours} onChange={e => setBlockForm({ ...blockForm, durationHours: e.target.value })} placeholder="Hours" />
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input className="input" placeholder="Reason (optional)" value={blockForm.reason} onChange={e => setBlockForm({ ...blockForm, reason: e.target.value })} />
                  <button onClick={() => handleBlock('BLOCK')} className="btn btn-danger-soft btn-sm"><Ban size={13} /> Block</button>
                </div>
              </div>
            )}

            <button onClick={() => handleDemote(controlAdmin._id)} className="btn btn-outline" style={{ width: '100%' }}>
              <Trash2 size={13} /> Demote Admin to Customer
            </button>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
