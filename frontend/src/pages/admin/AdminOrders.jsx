import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { RotateCcw } from 'lucide-react';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);

  const load = async () => {
    const res = await api.get('/admin/orders');
    setOrders(res.data.orders || []);
  };

  useEffect(() => { load(); }, []);

  const handleRefund = async (id) => {
    if (!window.confirm('Mark this order as REFUNDED?')) return;
    await api.post(`/admin/orders/${id}/refund`);
    load();
  };

  return (
    <AdminLayout title="Payments & Invoices" breadcrumb="Dashboard / Payments & Invoices">
      <div className="saas-card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap"><table className="saas-table">
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Customer</th>
              <th>Product</th>
              <th>Gateway</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(o => (
              <tr key={o._id}>
                <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{o.invoiceNumber}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{o.user?.name || 'User'}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{o.user?.email}</div>
                </td>
                <td>{o.product?.title || 'Plan'}</td>
                <td><span className="pill pill-gray">{o.paymentMethod}</span></td>
                <td style={{ fontWeight: 700 }}>{o.amount.toFixed(2)} {o.currency}</td>
                <td>
                  <span className={`pill ${o.status === 'COMPLETED' ? 'pill-green' : o.status === 'REFUNDED' ? 'pill-rose' : 'pill-amber'}`}>
                    {o.status}
                  </span>
                </td>
                <td style={{ fontSize: '12px', color: '#6b7280' }}>{new Date(o.createdAt).toLocaleString()}</td>
                <td>
                  {o.status === 'COMPLETED' && (
                    <button onClick={() => handleRefund(o._id)} className="btn btn-danger-soft btn-sm">
                      <RotateCcw size={12} /> Refund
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
