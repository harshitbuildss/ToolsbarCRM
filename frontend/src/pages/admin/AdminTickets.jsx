import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Send, CheckCircle2 } from 'lucide-react';

export default function AdminTickets() {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');

  const load = async () => {
    const res = await api.get('/admin/tickets');
    setTickets(res.data.tickets || []);
    if (selected) {
      const updated = (res.data.tickets || []).find(t => t._id === selected._id);
      if (updated) setSelected(updated);
    }
  };

  useEffect(() => { load(); }, []);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selected) return;
    const res = await api.post(`/admin/tickets/${selected._id}/reply`, { body: reply });
    setSelected(res.data.ticket);
    setReply('');
    load();
  };

  const changeStatus = async (status) => {
    const res = await api.post(`/admin/tickets/${selected._id}/reply`, { status });
    setSelected(res.data.ticket);
    load();
  };

  return (
    <AdminLayout title="Helpdesk Support" breadcrumb="Helpdesk / Support Tickets">
      <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '20px', minHeight: '560px' }}>
        {/* Ticket List */}
        <div className="saas-card" style={{ overflowY: 'auto', maxHeight: '75vh' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid #e5e7eb', fontWeight: 700, fontSize: '14px' }}>
            All Tickets ({tickets.length})
          </div>
          {tickets.map(t => (
            <div
              key={t._id}
              onClick={() => setSelected(t)}
              style={{
                padding: '14px 16px',
                borderBottom: '1px solid #f1f5f9',
                cursor: 'pointer',
                background: selected?._id === t._id ? '#f5f3ff' : 'transparent'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontFamily: 'monospace', fontSize: '11.5px', fontWeight: 700, color: '#7c3aed' }}>{t.ticketNumber}</span>
                <span className={`pill ${t.status === 'OPEN' ? 'pill-rose' : t.status === 'RESOLVED' ? 'pill-green' : 'pill-amber'}`}>{t.status}</span>
              </div>
              <div style={{ fontWeight: 600, fontSize: '13.5px', marginBottom: '2px' }}>{t.subject}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>{t.user?.name || t.user?.email}</div>
            </div>
          ))}
        </div>

        {/* Thread View */}
        <div className="saas-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {!selected ? (
            <div style={{ margin: 'auto', color: '#9ca3af', fontSize: '14px' }}>Select a ticket to view the conversation</div>
          ) : (
            <>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e5e7eb', paddingBottom: '14px', marginBottom: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{selected.subject}</h3>
                    <div style={{ fontSize: '12.5px', color: '#6b7280' }}>
                      {selected.ticketNumber} • {selected.user?.email} • Priority: <strong>{selected.priority}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => changeStatus('RESOLVED')} className="btn btn-outline btn-sm"><CheckCircle2 size={13} color="#10b981" /> Resolve</button>
                    <button onClick={() => changeStatus('CLOSED')} className="btn btn-outline btn-sm">Close</button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '360px', overflowY: 'auto', marginBottom: '16px' }}>
                  {(selected.messages || []).map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '12px',
                        background: m.senderRole === 'CUSTOMER' ? '#f9fafb' : '#f5f3ff',
                        border: m.senderRole === 'CUSTOMER' ? '1px solid #e5e7eb' : '1px solid #ddd6fe',
                        alignSelf: m.senderRole === 'CUSTOMER' ? 'flex-start' : 'flex-end',
                        maxWidth: '85%'
                      }}
                    >
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#6b7280', marginBottom: '4px' }}>
                        {m.senderName} ({m.senderRole}) • {new Date(m.createdAt).toLocaleString()}
                      </div>
                      <div style={{ fontSize: '13.5px', whiteSpace: 'pre-wrap' }}>{m.body}</div>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleReply} style={{ display: 'flex', gap: '10px', borderTop: '1px solid #e5e7eb', paddingTop: '14px' }}>
                <input className="input" placeholder="Write a reply..." value={reply} onChange={e => setReply(e.target.value)} />
                <button type="submit" className="btn btn-primary"><Send size={14} /> Send</button>
              </form>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
