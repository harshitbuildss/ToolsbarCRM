import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import AdminLayout from '../../components/AdminLayout';
import { Save, QrCode, Upload, Trash2 } from 'lucide-react';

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
    dashboardIdleMinutes: 15,
    universalQrUrl: '',
    universalUpiId: ''
  });
  const [saved, setSaved] = useState(false);
  const [qrError, setQrError] = useState('');

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrError('');
    if (file.size > 512 * 1024) {
      setQrError('QR image must be under 500 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm(prev => ({ ...prev, universalQrUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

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

        <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '16px', marginTop: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <QrCode size={16} color="#4f46e5" />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#111827' }}>UNIVERSAL PAYMENT QR & UPI (USED IN ALL BUY NOW SLIDE-TRAYS)</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', alignItems: 'start' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>UNIVERSAL UPI ID / PAYMENT HANDLE</label>
              <input
                className="input"
                placeholder="e.g. toolsbar@upi"
                value={form.universalUpiId || ''}
                onChange={e => setForm({ ...form, universalUpiId: e.target.value })}
              />
              <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginTop: '10px', marginBottom: '5px' }}>OR PASTE QR IMAGE URL</label>
              <input
                className="input"
                placeholder="https://... or upload QR image ->"
                value={form.universalQrUrl || ''}
                onChange={e => setForm({ ...form, universalQrUrl: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: '5px' }}>UPLOAD UNIVERSAL QR CODE (PNG / JPG)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Upload size={14} /> Upload QR
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleQrUpload} />
                </label>
                {form.universalQrUrl && (
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    onClick={() => setForm({ ...form, universalQrUrl: '' })}
                  >
                    <Trash2 size={13} /> Clear
                  </button>
                )}
              </div>
              {qrError && <div style={{ fontSize: '12px', color: '#dc2626', marginTop: '6px' }}>{qrError}</div>}
              {form.universalQrUrl && (
                <div style={{ marginTop: '10px', padding: '8px', border: '1px solid #e5e7eb', borderRadius: '10px', display: 'inline-block', background: '#fff' }}>
                  <img src={form.universalQrUrl} alt="Universal Payment QR" style={{ width: '110px', height: '110px', objectFit: 'contain', display: 'block' }} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
          <button type="submit" className="btn btn-primary"><Save size={15} /> Save Configuration</button>
          {saved && <span className="pill pill-green">Settings Saved!</span>}
        </div>
      </form>
    </AdminLayout>
  );
}
