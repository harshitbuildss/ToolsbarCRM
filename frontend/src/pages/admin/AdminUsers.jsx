import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import {
  Search, UserPlus, Upload, Tag, Award, MessageSquare,
  X, CheckCircle2, Ban, Clock, CreditCard, KeyRound, Trash2, ShieldOff
} from 'lucide-react';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals & CRM Drawer
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [csvText, setCsvText] = useState('email,name,crmStage\njohn@example.com,John Doe,LEAD');
  const [newUser, setNewUser] = useState({ email: '', name: '', username: '', phone: '', company: '', crmStage: 'LEAD', status: 'ACTIVE', password: '' });

  const [crmDrawer, setCrmDrawer] = useState(null); // Full CRM payload
  const [noteInput, setNoteInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [grantForm, setGrantForm] = useState({ productId: '', durationDays: 30 });
  const [newPassword, setNewPassword] = useState('');
  const [blockForm, setBlockForm] = useState({ blockType: 'TEMPORARY', durationHours: 24, reason: '' });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const [uRes, pRes] = await Promise.all([
        api.get('/admin/users', { params: { search, status: statusFilter, crmStage: stageFilter } }),
        api.get('/admin/products')
      ]);
      setUsers(uRes.data.users || []);
      setProducts(pRes.data.products || []);
      if (pRes.data.products?.length > 0 && !grantForm.productId) {
        setGrantForm(f => ({ ...f, productId: pRes.data.products[0]._id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [statusFilter, stageFilter]);

  const openCrm = async (userId) => {
    try {
      const res = await api.get(`/admin/users/${userId}`);
      setCrmDrawer(res.data);
    } catch (err) {
      alert('Failed to load user CRM profile.');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', newUser);
      setShowAdd(false);
      setNewUser({ email: '', name: '', username: '', phone: '', company: '', crmStage: 'LEAD', status: 'ACTIVE', password: '' });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add user.');
    }
  };

  const handleBulkImport = async () => {
    const lines = csvText.trim().split('\n').slice(1);
    const rows = lines.map(line => {
      const [email, name, crmStage] = line.split(',').map(s => s?.trim());
      return { email, name, crmStage: crmStage || 'LEAD' };
    });
    try {
      const res = await api.post('/admin/users/import', { rows });
      alert(`Imported ${res.data.imported} users (${res.data.skipped} skipped).`);
      setShowImport(false);
      fetchUsers();
    } catch (err) {
      alert('Import failed.');
    }
  };

  const handleUpdateCrmField = async (userId, patch) => {
    try {
      await api.patch(`/admin/users/${userId}`, patch);
      await openCrm(userId);
      fetchUsers();
    } catch (err) {
      alert('Failed to update user.');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    await api.post(`/admin/users/${crmDrawer.user._id}/notes`, { content: noteInput });
    setNoteInput('');
    openCrm(crmDrawer.user._id);
  };

  const handleAddTag = async () => {
    if (!tagInput.trim()) return;
    const nextTags = Array.from(new Set([...(crmDrawer.user.tags || []), tagInput.trim()]));
    setTagInput('');
    await handleUpdateCrmField(crmDrawer.user._id, { tags: nextTags });
  };

  const handleGrantSub = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/subscriptions/grant', {
        userId: crmDrawer.user._id,
        productId: grantForm.productId,
        durationDays: grantForm.durationDays
      });
      openCrm(crmDrawer.user._id);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to grant subscription.');
    }
  };

  const handleRevokeSub = async (subId) => {
    await api.post(`/admin/subscriptions/${subId}/revoke`);
    openCrm(crmDrawer.user._id);
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/users/${crmDrawer.user._id}/password`, { password: newPassword });
      setNewPassword('');
      alert('Password updated successfully!');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update password.');
    }
  };

  const handleBlockAction = async (action) => {
    try {
      await api.post(`/admin/users/${crmDrawer.user._id}/block`, { action, ...blockForm });
      await openCrm(crmDrawer.user._id);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update block status.');
    }
  };

  const handleDeleteUser = async () => {
    if (!window.confirm(`Permanently delete ${crmDrawer.user.email}? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/users/${crmDrawer.user._id}`);
      setCrmDrawer(null);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete user.');
    }
  };

  const statusPill = (s) => s === 'ACTIVE' ? 'pill-green' : s === 'PENDING' ? 'pill-amber' : s === 'EXPIRED' ? 'pill-rose' : 'pill-gray';
  const stagePill = (s) => s === 'VIP' ? 'pill-purple' : s === 'ACTIVE_CUSTOMER' ? 'pill-green' : s === 'TRIAL' ? 'pill-blue' : s === 'CHURNED' ? 'pill-rose' : 'pill-amber';

  return (
    <AdminLayout title="Users & CRM" breadcrumb="Users & CRM / Browse Users">
      {/* Toolbar */}
      <div className="saas-card" style={{ padding: '16px 20px', marginBottom: '20px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: '240px', flex: 1, maxWidth: '340px' }}>
            <Search size={15} color="#9ca3af" style={{ position: 'absolute', left: '12px', top: '11px' }} />
            <input
              className="input"
              style={{ paddingLeft: '34px' }}
              placeholder="Search name, email, tag..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && fetchUsers()}
            />
          </div>
          <select className="input" style={{ width: '150px' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="EXPIRED">Expired</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
          <select className="input" style={{ width: '170px' }} value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
            <option value="">All CRM Stages</option>
            <option value="LEAD">Lead</option>
            <option value="TRIAL">Trial</option>
            <option value="ACTIVE_CUSTOMER">Active Customer</option>
            <option value="VIP">VIP</option>
            <option value="CHURNED">Churned</option>
          </select>
          <button onClick={fetchUsers} className="btn btn-outline">Filter</button>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => setShowImport(true)} className="btn btn-outline">
            <Upload size={15} /> Import CSV
          </button>
          <button onClick={() => setShowAdd(true)} className="btn btn-primary">
            <UserPlus size={15} /> Add User
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
        <table className="saas-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Status</th>
              <th>CRM Stage</th>
              <th>Tags</th>
              <th>LTV / Payments</th>
              <th>Joined</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#6b7280' }}>Loading users...</td></tr>
            ) : users.map(u => (
              <tr key={u._id} style={{ cursor: 'pointer' }} onClick={() => openCrm(u._id)}>
                <td>
                  <div style={{ fontWeight: 700, color: '#111827' }}>{u.name || u.username}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{u.email}</div>
                </td>
                <td><span className={`pill ${statusPill(u.status)}`}>{u.status}</span></td>
                <td><span className={`pill ${stagePill(u.crmStage)}`}>{u.crmStage}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {(u.tags || []).slice(0, 3).map(t => (
                      <span key={t} className="pill pill-gray">{t}</span>
                    ))}
                  </div>
                </td>
                <td>
                  <div style={{ fontWeight: 700 }}>₹{(u.lifetimeValue || 0).toFixed(2)}</div>
                  <div style={{ fontSize: '11.5px', color: '#6b7280' }}>{u.totalPayments || 0} payments</div>
                </td>
                <td style={{ fontSize: '12px', color: '#6b7280' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td>
                  <button className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); openCrm(u._id); }}>
                    Open CRM
                  </button>
                </td>
              </tr>
            ))}
            {!loading && users.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#9ca3af' }}>No users match your search.</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Add User Modal */}
      {showAdd && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '480px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '18px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Add New Member / Lead</h3>
              <button onClick={() => setShowAdd(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="input" required type="email" placeholder="Email Address *" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="input" placeholder="Full Name" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} />
                <input className="input" placeholder="Username" value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="input" placeholder="Phone" value={newUser.phone} onChange={e => setNewUser({ ...newUser, phone: e.target.value })} />
                <input className="input" placeholder="Company" value={newUser.company} onChange={e => setNewUser({ ...newUser, company: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select className="input" value={newUser.crmStage} onChange={e => setNewUser({ ...newUser, crmStage: e.target.value })}>
                  <option value="LEAD">Lead</option>
                  <option value="TRIAL">Trial</option>
                  <option value="ACTIVE_CUSTOMER">Active Customer</option>
                  <option value="VIP">VIP</option>
                </select>
                <select className="input" value={newUser.status} onChange={e => setNewUser({ ...newUser, status: e.target.value })}>
                  <option value="ACTIVE">Active</option>
                  <option value="PENDING">Pending</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: '6px' }}>Create Member</button>
            </form>
          </div>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {showImport && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '500px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Import Users (CSV)</h3>
              <button onClick={() => setShowImport(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <p style={{ fontSize: '12.5px', color: '#6b7280', marginBottom: '10px' }}>
              Paste CSV rows with header: <code>email,name,crmStage</code>
            </p>
            <textarea className="input" rows={6} style={{ fontFamily: 'monospace', fontSize: '12px' }} value={csvText} onChange={e => setCsvText(e.target.value)} />
            <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
              <button onClick={handleBulkImport} className="btn btn-primary" style={{ flex: 1 }}>Run Import</button>
              <button onClick={() => setShowImport(false)} className="btn btn-outline">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Customer 360 CRM Slide-Over Drawer */}
      {crmDrawer && (
        <div className="drawer-backdrop" onClick={() => setCrmDrawer(null)}>
          <div className="drawer-panel" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', borderBottom: '1px solid #e5e7eb', paddingBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: 800 }}>{crmDrawer.user.name || crmDrawer.user.username}</h2>
                <div style={{ fontSize: '13px', color: '#6b7280' }}>{crmDrawer.user.email}</div>
                {crmDrawer.user.clerkId && (
                  <div style={{ fontSize: '11px', color: '#7c3aed', fontFamily: 'monospace', marginTop: '4px' }}>Clerk ID: {crmDrawer.user.clerkId}</div>
                )}
              </div>
              <button onClick={() => setCrmDrawer(null)} className="btn btn-outline btn-sm"><X size={15} /></button>
            </div>

            {/* CRM Stage & Status Controls */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '4px' }}>CRM STAGE</label>
                <select
                  className="input"
                  value={crmDrawer.user.crmStage}
                  onChange={e => handleUpdateCrmField(crmDrawer.user._id, { crmStage: e.target.value })}
                >
                  <option value="LEAD">Lead</option>
                  <option value="TRIAL">Trial</option>
                  <option value="ACTIVE_CUSTOMER">Active Customer</option>
                  <option value="VIP">VIP</option>
                  <option value="CHURNED">Churned</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '4px' }}>ACCOUNT STATUS</label>
                <select
                  className="input"
                  value={crmDrawer.user.status}
                  onChange={e => handleUpdateCrmField(crmDrawer.user._id, { status: e.target.value })}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="PENDING">Pending</option>
                  <option value="EXPIRED">Expired</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </div>
            </div>

            {/* Member IP Access Control */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569' }}>
                  IP ACCESS CONTROL ({['SUPER_ADMIN', 'ADMIN'].includes(crmDrawer.user.role) ? 'Unlimited for Admin' : `${(crmDrawer.user.allowedIps || []).length} / ${crmDrawer.user.maxAllowedIps || 2} IPs used`})
                </span>
                {!['SUPER_ADMIN', 'ADMIN'].includes(crmDrawer.user.role) && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await api.post(`/admin/users/${crmDrawer.user._id}/reset-ips`);
                      openCrmDrawer(crmDrawer.user._id);
                    }}
                  >
                    Reset IPs
                  </button>
                )}
              </div>
              {!['SUPER_ADMIN', 'ADMIN'].includes(crmDrawer.user.role) && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    className="input"
                    style={{ maxWidth: '200px' }}
                    value={crmDrawer.user.maxAllowedIps ?? ''}
                    onChange={e => handleUpdateCrmField(crmDrawer.user._id, { maxAllowedIps: e.target.value ? Number(e.target.value) : null })}
                  >
                    <option value="">Global Default (2)</option>
                    <option value={2}>2 IPs Max</option>
                    <option value={3}>3 IPs Max</option>
                  </select>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    {(crmDrawer.user.allowedIps || []).map(x => x.ip).join(', ') || 'No IPs recorded yet'}
                  </div>
                </div>
              )}
            </div>

            {/* Tags */}
            <div style={{ marginBottom: '22px' }}>
              <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '6px' }}>CRM TAGS</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                {(crmDrawer.user.tags || []).map(tag => (
                  <span key={tag} className="pill pill-purple" style={{ cursor: 'pointer' }} onClick={() => handleUpdateCrmField(crmDrawer.user._id, { tags: crmDrawer.user.tags.filter(t => t !== tag) })}>
                    {tag} ×
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input className="input" placeholder="Add tag..." value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddTag()} />
                <button onClick={handleAddTag} className="btn btn-outline btn-sm"><Tag size={14} /> Add</button>
              </div>
            </div>

            {/* Grant Manual Subscription */}
            <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '14px', marginBottom: '22px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Award size={15} color="#7c3aed" /> Subscriptions ({crmDrawer.subscriptions?.length || 0})
              </div>
              <form onSubmit={handleGrantSub} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <select className="input" value={grantForm.productId} onChange={e => setGrantForm({ ...grantForm, productId: e.target.value })}>
                  {products.map(p => <option key={p._id} value={p._id}>{p.title}</option>)}
                </select>
                <input className="input" type="number" style={{ width: '85px' }} value={grantForm.durationDays} onChange={e => setGrantForm({ ...grantForm, durationDays: e.target.value })} title="Duration Days" />
                <button type="submit" className="btn btn-primary btn-sm">Grant</button>
              </form>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {(crmDrawer.subscriptions || []).map(sub => (
                  <div key={sub._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12.5px' }}>
                    <div>
                      <strong>{sub.product?.title}</strong>
                      <div style={{ fontSize: '11px', color: '#6b7280' }}>Ends: {new Date(sub.currentPeriodEnd).toLocaleDateString()} • {sub.status}</div>
                    </div>
                    {sub.status === 'ACTIVE' && (
                      <button onClick={() => handleRevokeSub(sub._id)} className="btn btn-danger-soft btn-sm">Revoke</button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* CRM Internal Notes */}
            <div style={{ marginBottom: '22px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MessageSquare size={15} color="#7c3aed" /> CRM Internal Notes
              </div>
              <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                <input className="input" placeholder="Log a call, follow-up, or support note..." value={noteInput} onChange={e => setNoteInput(e.target.value)} />
                <button type="submit" className="btn btn-dark btn-sm">Save</button>
              </form>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                {(crmDrawer.user.notes || []).map(n => (
                  <div key={n._id} style={{ background: '#f5f3ff', padding: '10px 12px', borderRadius: '8px', fontSize: '12.5px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#6b7280', marginBottom: '3px' }}>
                      <strong>{n.authorName}</strong>
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <div>{n.content}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment History */}
            <div style={{ marginBottom: '22px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CreditCard size={15} color="#10b981" /> Invoices ({crmDrawer.orders?.length || 0})
              </div>
              {(crmDrawer.orders || []).map(o => (
                <div key={o._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: '12.5px' }}>
                  <span><strong>{o.invoiceNumber}</strong> • {o.product?.title}</span>
                  <span><strong>{o.amount} {o.currency}</strong> ({o.status})</span>
                </div>
              ))}
            </div>

            {/* Security & Account Control (Password Set + Temporary/Permanent Block + Delete) */}
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#991b1b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldOff size={15} /> Security & Account Controls
              </div>

              <form onSubmit={handleSetPassword} style={{ display: 'flex', gap: '8px' }}>
                <input className="input" type="password" minLength={8} required placeholder="Set new password (min 8 chars)..." value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                <button type="submit" className="btn btn-dark btn-sm"><KeyRound size={13} /> Set Password</button>
              </form>

              {crmDrawer.user.status === 'SUSPENDED' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '10px', borderRadius: '8px', fontSize: '12.5px' }}>
                  <div>
                    <strong style={{ color: '#dc2626' }}>Blocked ({crmDrawer.user.blockType})</strong>
                    {crmDrawer.user.blockedUntil && <div style={{ fontSize: '11px', color: '#6b7280' }}>Until: {new Date(crmDrawer.user.blockedUntil).toLocaleString()}</div>}
                    {crmDrawer.user.blockReason && <div style={{ fontSize: '11px', color: '#6b7280' }}>Reason: {crmDrawer.user.blockReason}</div>}
                  </div>
                  <button onClick={() => handleBlockAction('UNBLOCK')} className="btn btn-primary btn-sm">Unblock Account</button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '8px' }}>
                    <select className="input" value={blockForm.blockType} onChange={e => setBlockForm({ ...blockForm, blockType: e.target.value })}>
                      <option value="TEMPORARY">Temporary Block</option>
                      <option value="PERMANENT">Permanent Ban</option>
                    </select>
                    {blockForm.blockType === 'TEMPORARY' && (
                      <input className="input" type="number" min={1} value={blockForm.durationHours} onChange={e => setBlockForm({ ...blockForm, durationHours: e.target.value })} placeholder="Hours" title="Hours" />
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input className="input" placeholder="Block reason (optional)" value={blockForm.reason} onChange={e => setBlockForm({ ...blockForm, reason: e.target.value })} />
                    <button onClick={() => handleBlockAction('BLOCK')} className="btn btn-danger-soft btn-sm"><Ban size={13} /> Block</button>
                  </div>
                </div>
              )}

              <button onClick={handleDeleteUser} className="btn btn-danger-soft btn-sm" style={{ width: '100%' }}>
                <Trash2 size={13} /> Delete User Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
