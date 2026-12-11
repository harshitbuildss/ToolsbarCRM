import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getCrmHref, isPublicHost } from '../utils/domains';
import {
  FolderLock, CreditCard, Ticket, Share2, ExternalLink,
  Rocket, ShieldCheck, LogOut, Plus, Copy, Send, X, Menu
} from 'lucide-react';

export default function ClientPortal() {
  const { user, isAdmin, isClerkEnabled, logout } = useAuth();
  const [tab, setTab] = useState('resources');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [data, setData] = useState({ subscriptions: [], unlockedResources: [], orders: [], tickets: [], affiliate: null });
  const [loading, setLoading] = useState(true);
  const [activeResource, setActiveResource] = useState(null);

  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'GENERAL', message: '' });
  const [showTicketModal, setShowTicketModal] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/client/portal');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openResource = async (id) => {
    try {
      const res = await api.get(`/client/resources/${id}/access`);
      setActiveResource(res.data.resource);
    } catch (err) {
      alert(err.response?.data?.error || 'Access denied.');
    }
  };

  const createTicket = async (e) => {
    e.preventDefault();
    await api.post('/client/tickets', ticketForm);
    setShowTicketModal(false);
    setTicketForm({ subject: '', category: 'GENERAL', message: '' });
    load();
  };

  const joinAffiliate = async () => {
    await api.post('/client/affiliate/join');
    load();
  };

  const activeSub = (data.subscriptions || []).find(s => s.status === 'ACTIVE');
  const daysLeft = activeSub
    ? Math.max(0, Math.ceil((new Date(activeSub.currentPeriodEnd) - new Date()) / (1000 * 60 * 60 * 24)))
    : 0;

  return (
    <div className="saas-shell">
      {/* Dark Midnight-Violet Sidebar (Cloud Dock style) */}
      <aside className="dark-sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px', padding: '0 4px' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #7c3aed, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>T</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '15px', color: '#fff' }}>Toolsbar Portal</div>
            <div style={{ fontSize: '11px', color: '#9ca3af' }}>Member Workspace</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <Link to="/members-dashboard" className="nav-item" style={{ background: 'linear-gradient(90deg, #6366f1, #8b5cf6)', color: '#fff', fontWeight: 600, marginBottom: '6px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Rocket size={16} /> Tools Dashboard</span>
          </Link>
          <button className={`nav-item ${tab === 'resources' ? 'active' : ''}`} onClick={() => setTab('resources')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><FolderLock size={16} /> Unlocked Vault</span>
          </button>
          <button className={`nav-item ${tab === 'billing' ? 'active' : ''}`} onClick={() => setTab('billing')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><CreditCard size={16} /> Memberships & Invoices</span>
          </button>
          <button className={`nav-item ${tab === 'tickets' ? 'active' : ''}`} onClick={() => setTab('tickets')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Ticket size={16} /> Helpdesk Support</span>
          </button>
          <button className={`nav-item ${tab === 'affiliate' ? 'active' : ''}`} onClick={() => setTab('affiliate')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Share2 size={16} /> Affiliate Partner</span>
          </button>
        </div>

        {/* Cloud Dock Rocket Expiry Card */}
        <div className="sidebar-promo">
          <div style={{ width: '40px', height: '40px', borderRadius: '12px', margin: '0 auto 10px', background: 'linear-gradient(135deg, #f97316, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Rocket size={20} />
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#fff', marginBottom: '4px' }}>
            {activeSub ? `${daysLeft} Days Remaining` : 'No Active Plan'}
          </div>
          <div style={{ fontSize: '11.5px', color: '#9ca3af', marginBottom: '12px' }}>
            {activeSub ? activeSub.product?.title : 'Upgrade to unlock all tools & vaults.'}
          </div>
          <Link to="/store" className="btn btn-primary btn-sm" style={{ width: '100%' }}>
            Upgrade / Renew
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-workspace">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button className="mobile-menu-btn" onClick={() => setMobileNavOpen(true)} aria-label="Open Menu">
              <Menu size={18} />
            </button>
            <div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Member Portal / {tab.toUpperCase()}</div>
              <div style={{ fontSize: '17px', fontWeight: 700 }}>Welcome, {user?.name || user?.email}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAdmin && (
              isPublicHost()
                ? <a href={getCrmHref('/admin')} target="_blank" rel="noreferrer" className="btn btn-dark btn-sm hide-mobile"><ShieldCheck size={14} /> Admin CRM</a>
                : <Link to="/admin" className="btn btn-dark btn-sm hide-mobile"><ShieldCheck size={14} /> Admin CMS</Link>
            )}
            <Link to="/store" className="btn btn-outline btn-sm hide-mobile">Browse Plans</Link>
            {isClerkEnabled ? <UserButton afterSignOutUrl="/login" /> : (
              <button onClick={logout} className="btn btn-outline btn-sm"><LogOut size={14} /> Sign Out</button>
            )}
          </div>
        </header>

        <main className="workspace-body">
          {loading ? (
            <div className="saas-card" style={{ padding: '40px', textAlign: 'center' }}>Loading portal...</div>
          ) : (
            <>
              {tab === 'resources' && (
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Unlocked Tools & Protected Content</h2>
                  {data.unlockedResources.length === 0 ? (
                    <div className="saas-card" style={{ padding: '40px', textAlign: 'center' }}>
                      <p style={{ color: '#6b7280', marginBottom: '16px' }}>You don't have any active memberships yet.</p>
                      <Link to="/store" className="btn btn-primary">Explore Plans</Link>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                      {data.unlockedResources.map(r => (
                        <div key={r._id} className="saas-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                              <span className="pill pill-purple">{r.resourceType}</span>
                              {r.unlockedVia && <span className="pill pill-green">{r.unlockedVia}</span>}
                            </div>
                            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>{r.title}</h3>
                            <p style={{ fontSize: '13px', color: '#6b7280' }}>{r.description}</p>
                          </div>
                          <button onClick={() => openResource(r._id)} className="btn btn-primary btn-sm">
                            <ExternalLink size={14} /> Open Resource
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'billing' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div className="saas-card" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px' }}>My Subscriptions</h3>
                    {data.subscriptions.map(s => (
                      <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
                        <div>
                          <strong>{s.product?.title}</strong>
                          <div style={{ fontSize: '12px', color: '#6b7280' }}>Expires: {new Date(s.currentPeriodEnd).toLocaleDateString()}</div>
                        </div>
                        <span className={`pill ${s.status === 'ACTIVE' ? 'pill-green' : 'pill-gray'}`}>{s.status}</span>
                      </div>
                    ))}
                  </div>
                  <div className="saas-card" style={{ overflow: 'hidden' }}>
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', fontWeight: 700 }}>Invoices</div>
                    <table className="saas-table">
                      <thead><tr><th>Invoice</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                      <tbody>
                        {data.orders.map(o => (
                          <tr key={o._id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{o.invoiceNumber}</td>
                            <td>{o.product?.title}</td>
                            <td>{o.amount} {o.currency}</td>
                            <td><span className="pill pill-green">{o.status}</span></td>
                            <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'tickets' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 700 }}>My Support Tickets</h2>
                    <button onClick={() => setShowTicketModal(true)} className="btn btn-primary btn-sm"><Plus size={14} /> Open Ticket</button>
                  </div>
                  <div className="saas-card" style={{ overflow: 'hidden' }}>
                    <table className="saas-table">
                      <thead><tr><th>Ticket #</th><th>Subject</th><th>Status</th><th>Messages</th></tr></thead>
                      <tbody>
                        {data.tickets.map(t => (
                          <tr key={t._id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{t.ticketNumber}</td>
                            <td>{t.subject}</td>
                            <td><span className="pill pill-purple">{t.status}</span></td>
                            <td>{t.messages?.length || 0} replies</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'affiliate' && (
                <div className="saas-card" style={{ padding: '28px', maxWidth: '640px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Affiliate Partner Program</h2>
                  {!data.affiliate ? (
                    <>
                      <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '16px' }}>Earn 20% recurring commission on every referral.</p>
                      <button onClick={joinAffiliate} className="btn btn-primary">Activate My Referral Link</button>
                    </>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{ background: '#f5f3ff', padding: '14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <code style={{ fontSize: '13px', color: '#5b21b6' }}>{window.location.origin}/store?ref={data.affiliate.referralCode}</code>
                        <button className="btn btn-dark btn-sm" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/store?ref=${data.affiliate.referralCode}`); alert('Copied!'); }}>
                          <Copy size={13} /> Copy
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                        <div className="saas-card" style={{ padding: '14px' }}><div style={{ fontSize: '12px', color: '#6b7280' }}>Conversions</div><strong style={{ fontSize: '20px' }}>{data.affiliate.totalConversions}</strong></div>
                        <div className="saas-card" style={{ padding: '14px' }}><div style={{ fontSize: '12px', color: '#6b7280' }}>Total Earned</div><strong style={{ fontSize: '20px' }}>₹{data.affiliate.totalEarned}</strong></div>
                        <div className="saas-card" style={{ padding: '14px' }}><div style={{ fontSize: '12px', color: '#6b7280' }}>Pending Payout</div><strong style={{ fontSize: '20px', color: '#d97706' }}>₹{data.affiliate.pendingPayout}</strong></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Slide-Out Drawer */}
      {mobileNavOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileNavOpen(false)}>
          <div className="mobile-drawer-panel" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <strong style={{ color: '#fff' }}>Toolsbar Portal</strong>
              <button onClick={() => setMobileNavOpen(false)} style={{ background: 'transparent', border: 'none', color: '#9ca3af' }}><X size={20} /></button>
            </div>
            {[
              ['resources', 'Unlocked Vault', FolderLock],
              ['billing', 'Memberships & Invoices', CreditCard],
              ['tickets', 'Helpdesk Support', Ticket],
              ['affiliate', 'Affiliate Partner', Share2]
            ].map(([key, label, Icon]) => (
              <button key={key} className={`nav-item ${tab === key ? 'active' : ''}`} onClick={() => { setTab(key); setMobileNavOpen(false); }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Icon size={16} /> {label}</span>
              </button>
            ))}
            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Link to="/store" className="btn btn-primary btn-sm" onClick={() => setMobileNavOpen(false)}>Browse Plans</Link>
              {isAdmin && <Link to="/admin" className="btn btn-outline btn-sm" onClick={() => setMobileNavOpen(false)}>Admin CMS</Link>}
            </div>
          </div>
        </div>
      )}

      {/* Resource Access Modal */}
      {activeResource && (
        <div className="modal-backdrop" onClick={() => setActiveResource(null)}>
          <div className="saas-card" style={{ width: '100%', maxWidth: '480px', padding: '24px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>{activeResource.title}</h3>
              <button onClick={() => setActiveResource(null)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '13px', wordBreak: 'break-all', marginBottom: '16px' }}>
              {activeResource.payload}
            </div>
            {activeResource.payload?.startsWith('http') && (
              <a href={activeResource.payload} target="_blank" rel="noreferrer" className="btn btn-primary" style={{ width: '100%' }}>
                <ExternalLink size={15} /> Launch Destination
              </a>
            )}
          </div>
        </div>
      )}

      {/* New Ticket Modal */}
      {showTicketModal && (
        <div className="modal-backdrop">
          <div className="saas-card" style={{ width: '100%', maxWidth: '460px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Open Support Ticket</h3>
              <button onClick={() => setShowTicketModal(false)} className="btn btn-outline btn-sm"><X size={14} /></button>
            </div>
            <form onSubmit={createTicket} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input className="input" required placeholder="Subject" value={ticketForm.subject} onChange={e => setTicketForm({ ...ticketForm, subject: e.target.value })} />
              <select className="input" value={ticketForm.category} onChange={e => setTicketForm({ ...ticketForm, category: e.target.value })}>
                <option value="GENERAL">General</option>
                <option value="BILLING">Billing</option>
                <option value="ACCESS_ISSUE">Access Issue</option>
                <option value="TECHNICAL">Technical</option>
              </select>
              <textarea className="input" rows={4} required placeholder="Describe your issue..." value={ticketForm.message} onChange={e => setTicketForm({ ...ticketForm, message: e.target.value })} />
              <button type="submit" className="btn btn-primary"><Send size={14} /> Submit Ticket</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
