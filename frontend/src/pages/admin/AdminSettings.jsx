import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Save } from 'lucide-react';

export default function AdminSettings() {
  const [form, setForm] = useState({
    siteName: 'Toolsbar CMS',
    supportEmail: 'connectoolsbar@gmail.com',
    defaultCurrency: 'INR',
    cronEnabled: true,
    autoresponderEnabled: true,
    razorpayEnabled: true,
    stripeEnabled: true,
    defaultAffiliateRate: 20,
    defaultMemberMaxIps: 2,
    dashboardIdleMinutes: 15
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then(res => {
      if (res.data.settings) setForm(res.data.settings);
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.put('/admin/settings', form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <AdminLayout title="Site Configuration" breadcrumb="Configuration / Setup & Gateways">
      <form onSubmit={handleSave} className="saas-card" style={{ padding: '28px', maxWidth: '720px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>SITE NAME</label>
            <input className="input" value={form.siteName} onChange={e => setForm({ ...form, siteName: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>SUPPORT EMAIL</label>
            <input className="input" value={form.supportEmail} onChange={e => setForm({ ...form, supportEmail: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>DEFAULT CURRENCY</label>
            <select className="input" value={form.defaultCurrency} onChange={e => setForm({ ...form, defaultCurrency: e.target.value })}>
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>DEFAULT AFFILIATE RATE (%)</label>
            <input className="input" type="number" value={form.defaultAffiliateRate} onChange={e => setForm({ ...form, defaultAffiliateRate: Number(e.target.value) })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>MEMBER IP LIMIT (DEFAULT 2, ADMIN UNLIMITED)</label>
            <select className="input" value={form.defaultMemberMaxIps ?? 2} onChange={e => setForm({ ...form, defaultMemberMaxIps: Number(e.target.value) })}>
              <option value={2}>2 IPs per Member (Default)</option>
              <option value={3}>3 IPs per Member</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>DASHBOARD IDLE AUTO-LOGOUT</label>
            <select className="input" value={form.dashboardIdleMinutes ?? 15} onChange={e => setForm({ ...form, dashboardIdleMinutes: Number(e.target.value) })}>
              <option value={15}>15 Minutes (Recommended)</option>
              <option value={20}>20 Minutes</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', paddingTop: '8px' }}>
          {[
            ['cronEnabled', 'Enable External Cron Automation'],
            ['autoresponderEnabled', 'Enable Periodic Autoresponders'],
            ['razorpayEnabled', 'Enable Razorpay Gateway'],
            ['stripeEnabled', 'Enable Stripe Gateway']
          ].map(([key, label]) => (
            <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 500 }}>
              <input type="checkbox" checked={Boolean(form[key])} onChange={e => setForm({ ...form, [key]: e.target.checked })} />
              {label}
            </label>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
          <button type="submit" className="btn btn-primary"><Save size={15} /> Save Configuration</button>
          {saved && <span className="pill pill-green">Settings Saved!</span>}
        </div>
      </form>
    </AdminLayout>
  );
}
