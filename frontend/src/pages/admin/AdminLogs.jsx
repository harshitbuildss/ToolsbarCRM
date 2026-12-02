import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/admin/logs').then(res => setLogs(res.data.logs || []));
  }, []);

  return (
    <AdminLayout title="System Audit Logs" breadcrumb="Utilities / System Logs">
      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Module</th>
              <th>Action</th>
              <th>Actor</th>
              <th>Details</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l._id}>
                <td><span className="pill pill-purple">{l.module}</span></td>
                <td style={{ fontWeight: 600 }}>{l.action}</td>
                <td style={{ fontSize: '12.5px', color: '#6b7280' }}>{l.actorEmail}</td>
                <td style={{ fontSize: '13px' }}>{l.details}</td>
                <td style={{ fontSize: '12px', color: '#9ca3af' }}>{new Date(l.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </AdminLayout>
  );
}
