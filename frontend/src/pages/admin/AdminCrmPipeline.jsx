import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { ArrowRight } from 'lucide-react';

const STAGES = [
  { key: 'LEAD', label: 'Leads', color: '#f59e0b' },
  { key: 'TRIAL', label: 'Trialing', color: '#3b82f6' },
  { key: 'ACTIVE_CUSTOMER', label: 'Active Customers', color: '#10b981' },
  { key: 'VIP', label: 'VIP Members', color: '#7c3aed' },
  { key: 'CHURNED', label: 'Churned / Win-back', color: '#ef4444' }
];

export default function AdminCrmPipeline() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', { params: { role: 'CUSTOMER' } });
      setUsers(res.data.users || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const moveStage = async (userId, nextStage) => {
    await api.patch(`/admin/users/${userId}`, { crmStage: nextStage });
    load();
  };

  return (
    <AdminLayout title="CRM Sales Pipeline" breadcrumb="Users & CRM / CRM Pipeline">
      {loading ? (
        <div className="saas-card" style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>Loading CRM pipeline...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(220px, 1fr))', gap: '16px', overflowX: 'auto', paddingBottom: '10px' }}>
          {STAGES.map((stage, idx) => {
            const list = users.filter(u => (u.crmStage || 'LEAD') === stage.key);
            const nextStage = STAGES[idx + 1];
            return (
              <div key={stage.key} className="saas-card" style={{ padding: '14px', background: '#f9fafb', minHeight: '500px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '10px', borderBottom: `2px solid ${stage.color}` }}>
                  <span style={{ fontWeight: 700, fontSize: '13.5px' }}>{stage.label}</span>
                  <span className="pill pill-gray">{list.length}</span>
                </div>

                {list.map(u => (
                  <div key={u._id} className="saas-card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{u.name || u.username}</div>
                      <div style={{ fontSize: '11.5px', color: '#6b7280', wordBreak: 'break-all' }}>{u.email}</div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                      <span style={{ fontWeight: 700, color: '#111827' }}>LTV: ₹{u.lifetimeValue || 0}</span>
                      {nextStage && (
                        <button
                          onClick={() => moveStage(u._id, nextStage.key)}
                          className="btn btn-outline btn-sm"
                          title={`Move to ${nextStage.label}`}
                        >
                          <ArrowRight size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
