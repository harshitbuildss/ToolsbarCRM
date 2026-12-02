import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import {
  AlertCircle, Ticket, Users, CreditCard, TrendingUp,
  ArrowUpRight, Clock, CheckCircle2, RefreshCw
} from 'lucide-react';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/overview');
      setData(res.data);
    } catch (err) {
      console.error('Overview load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const notices = data?.notices || {};
  const today = data?.today || {};
  const week = data?.thisWeek || {};
  const usersRep = data?.usersReport || { pending: 0, active: 0, expired: 0, activeFree: 0, total: 0 };
  const maxBar = Math.max(usersRep.pending, usersRep.active, usersRep.expired, usersRep.activeFree, 1);

  const statusPill = (status) => {
    if (status === 'ACTIVE' || status === 'COMPLETED') return 'pill-green';
    if (status === 'PENDING') return 'pill-amber';
    if (status === 'EXPIRED' || status === 'REFUNDED') return 'pill-rose';
    return 'pill-gray';
  };

  return (
    <AdminLayout
      title="Overview"
      breadcrumb="Dashboard / Overview / Recent Activity"
      openTicketsCount={notices.openTickets || 0}
    >
      {/* aMember-style System Notices */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
        {notices.openTickets > 0 && (
          <div style={{
            background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px',
            padding: '11px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            fontSize: '13.5px', color: '#1e40af'
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Ticket size={16} />
              You have <strong>{notices.openTickets} ticket(s)</strong> that require your attention.
            </span>
            <Link to="/admin/tickets" className="btn btn-sm btn-outline">Open Helpdesk</Link>
          </div>
        )}
        {!notices.cronEnabled && (
          <div style={{
            background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px',
            padding: '11px 16px', display: 'flex', alignItems: 'center', gap: '8px',
            fontSize: '13.5px', color: '#991b1b'
          }}>
            <AlertCircle size={16} />
            External cron is disabled in Configuration. Enable it for automated expiration & billing reminders.
          </div>
        )}
      </div>

      {loading && !data ? (
        <div className="saas-card" style={{ padding: '48px', textAlign: 'center', color: '#6b7280' }}>
          Loading MongoDB analytics...
        </div>
      ) : (
        <>
          {/* Top Row: Today & This Week + Users Report Chart */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '24px' }}>
            {/* Today & This Week Card */}
            <div className="saas-card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Today <span style={{ color: '#6b7280', fontWeight: 500, fontSize: '12.5px' }}>{today.dateLabel}</span></h3>
                <button onClick={load} className="btn btn-outline btn-sm" title="Refresh"><RefreshCw size={13} /></button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', fontSize: '13px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Payments</span><strong>{today.payments || 0} (₹{today.revenue || 0})</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Registrations</span><strong>{today.registrations || 0}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Refunds</span><strong>{today.refunds || 0}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Cancellations</span><strong>{today.cancellations || 0}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Affiliate Comm.</span><strong>₹{(today.affiliateCommission || 0).toFixed(2)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Rebills</span><strong>{today.rebills || 0}</strong></div>
              </div>

              <h3 style={{ fontSize: '15px', fontWeight: 700, paddingTop: '14px', borderTop: '1px solid #f1f5f9', marginBottom: '14px' }}>
                This Week <span style={{ color: '#6b7280', fontWeight: 500, fontSize: '12.5px' }}>(Sun–Sat)</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Payments</span><strong>{week.payments || 0} (₹{week.revenue || 0})</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Registrations</span><strong>{week.registrations || 0}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Refunds</span><strong>{week.refunds || 0}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Cancellations</span><strong>{week.cancellations || 0}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Affiliate Comm.</span><strong>₹{(week.affiliateCommission || 0).toFixed(2)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#6b7280' }}>Rebills</span><strong>{week.rebills || 0}</strong></div>
              </div>
            </div>

            {/* Users Report Bar Chart (aMember style) */}
            <div className="saas-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Users Report</h3>
                <span className="pill pill-purple">{usersRep.total} Total</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: '165px', padding: '16px 10px 0', borderBottom: '1px solid #e5e7eb' }}>
                {[
                  { label: 'Pending', value: usersRep.pending, color: '#f59e0b' },
                  { label: 'Active', value: usersRep.active, color: '#7c3aed' },
                  { label: 'Expired', value: usersRep.expired, color: '#ef4444' },
                  { label: 'Active (Free)', value: usersRep.activeFree, color: '#10b981' }
                ].map(bar => (
                  <div key={bar.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1 }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#374151' }}>{bar.value}</span>
                    <div style={{
                      width: '44px',
                      height: `${Math.max(10, Math.round((bar.value / maxBar) * 115))}px`,
                      background: bar.color,
                      borderRadius: '8px 8px 0 0',
                      transition: 'height 0.3s ease'
                    }} />
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-around', paddingTop: '8px', fontSize: '11.5px', color: '#6b7280', fontWeight: 600 }}>
                <span>Pending</span>
                <span>Active</span>
                <span>Expired</span>
                <span>Active (Free)</span>
              </div>
            </div>
          </div>

          {/* Middle Row: Last 5 Customers + Last 5 Payments */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '20px', marginBottom: '24px' }}>
            {/* Last 5 Customers */}
            <div className="saas-card" style={{ overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Last 5 Customers</h3>
                <Link to="/admin/users" style={{ fontSize: '12.5px', color: '#7c3aed', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  View all <ArrowUpRight size={14} />
                </Link>
              </div>
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Status</th>
                    <th>Added</th>
                    <th>Payments</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.last5Customers || []).map(u => (
                    <tr key={u._id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#111827' }}>{u.name || u.username}</div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>{u.email}</div>
                      </td>
                      <td><span className={`pill ${statusPill(u.status)}`}>{u.status}</span></td>
                      <td style={{ fontSize: '12px', color: '#6b7280' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td style={{ fontWeight: 600 }}>{u.totalPayments > 0 ? u.totalPayments : 'Never'}</td>
                    </tr>
                  ))}
                  {(!data?.last5Customers || data.last5Customers.length === 0) && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: '#9ca3af' }}>No customers yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Last 5 Payments */}
            <div className="saas-card" style={{ overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Last 5 Payments</h3>
                <Link to="/admin/orders" style={{ fontSize: '12.5px', color: '#7c3aed', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  All invoices <ArrowUpRight size={14} />
                </Link>
              </div>
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Item</th>
                    <th>Amount</th>
                    <th>User</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.last5Payments || []).map(p => (
                    <tr key={p._id}>
                      <td>
                        <div style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '12.5px' }}>{p.invoiceNumber}</div>
                        <div style={{ fontSize: '11px', color: '#6b7280' }}>{p.paymentMethod} • {new Date(p.createdAt).toLocaleDateString()}</div>
                      </td>
                      <td style={{ fontWeight: 500 }}>{p.product?.title || 'Membership'}</td>
                      <td>
                        <span style={{ fontWeight: 700 }}>{p.amount.toFixed(2)} {p.currency}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{p.user?.name || 'User'}</div>
                        <div style={{ fontSize: '11.5px', color: '#6b7280' }}>{p.user?.email}</div>
                      </td>
                    </tr>
                  ))}
                  {(!data?.last5Payments || data.last5Payments.length === 0) && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: '#9ca3af' }}>No payments recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="saas-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px' }}>Recent Activity</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(data?.recentActivity || []).map(act => (
                <div key={act._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f9fafb', borderRadius: '10px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className="pill pill-purple">{act.module}</span>
                    <strong>{act.action}</strong>
                    <span style={{ color: '#6b7280' }}>{act.details}</span>
                  </div>
                  <span style={{ fontSize: '11.5px', color: '#9ca3af' }}>{new Date(act.createdAt).toLocaleString()}</span>
                </div>
              ))}
              {(!data?.recentActivity || data.recentActivity.length === 0) && (
                <div style={{ color: '#9ca3af', fontSize: '13px' }}>No activity logs yet.</div>
              )}
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
