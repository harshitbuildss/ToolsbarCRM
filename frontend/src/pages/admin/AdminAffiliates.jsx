import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { CheckCircle2 } from 'lucide-react';

export default function AdminAffiliates() {
  const [data, setData] = useState({ affiliates: [], commissions: [] });

  const load = async () => {
    const res = await api.get('/admin/affiliates');
    setData(res.data);
  };

  useEffect(() => { load(); }, []);

  const payCommission = async (id) => {
    await api.post(`/admin/affiliates/commissions/${id}/pay`);
    load();
  };

  return (
    <AdminLayout title="Affiliates & Commissions" breadcrumb="Affiliates / Partners & Payouts">
      <div className="saas-card" style={{ overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', fontWeight: 700 }}>Affiliate Partners</div>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Partner</th>
              <th>Referral Code</th>
              <th>Rate</th>
              <th>Conversions</th>
              <th>Total Earned</th>
              <th>Pending Payout</th>
            </tr>
          </thead>
          <tbody>
            {data.affiliates.map(a => (
              <tr key={a._id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{a.user?.name}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{a.user?.email}</div>
                </td>
                <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#7c3aed' }}>{a.referralCode}</td>
                <td>{a.commissionRate}%</td>
                <td>{a.totalConversions}</td>
                <td style={{ fontWeight: 700 }}>₹{a.totalEarned.toFixed(2)}</td>
                <td style={{ fontWeight: 700, color: '#d97706' }}>₹{a.pendingPayout.toFixed(2)}</td>
              </tr>
            ))}
            {data.affiliates.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: '#9ca3af' }}>No affiliates joined yet. Customers can join from their Portal.</td></tr>
            )}
          </tbody>
        </table></div>
      </div>

      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', fontWeight: 700 }}>Commission Ledger</div>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Affiliate</th>
              <th>Referred User</th>
              <th>Order Amount</th>
              <th>Commission</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.commissions.map(c => (
              <tr key={c._id}>
                <td>{c.affiliate?.user?.email}</td>
                <td>{c.referredUser?.email}</td>
                <td>₹{c.orderAmount}</td>
                <td style={{ fontWeight: 700 }}>₹{c.commissionAmount}</td>
                <td><span className={`pill ${c.status === 'PAID' ? 'pill-green' : 'pill-amber'}`}>{c.status}</span></td>
                <td>
                  {c.status !== 'PAID' && (
                    <button onClick={() => payCommission(c._id)} className="btn btn-outline btn-sm">
                      <CheckCircle2 size={13} color="#10b981" /> Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </AdminLayout>
  );
}
