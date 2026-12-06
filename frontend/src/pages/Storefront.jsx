import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CheckCircle2, Sparkles, Tag, ArrowRight, ShieldCheck } from 'lucide-react';

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [searchParams] = useSearchParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const refCode = searchParams.get('ref') || localStorage.getItem('toolsbar_ref') || '';

  useEffect(() => {
    if (searchParams.get('ref')) {
      localStorage.setItem('toolsbar_ref', searchParams.get('ref'));
    }
    api.get('/client/products').then(res => setProducts(res.data.products || [])).catch(() => {});
  }, [searchParams]);

  const checkCoupon = async () => {
    try {
      const res = await api.post('/client/coupons/validate', { code: couponCode });
      setAppliedCoupon(res.data.coupon);
      alert(`Coupon ${res.data.coupon.code} applied!`);
    } catch (err) {
      alert(err.response?.data?.error || 'Invalid coupon.');
    }
  };

  const handleCheckout = async (productId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await api.post('/client/checkout', {
        productId,
        couponCode: appliedCoupon?.code || '',
        paymentMethod: 'razorpay',
        referralCode: refCode
      });
      alert('Subscription activated! Redirecting to your Members Dashboard.');
      navigate('/members-dashboard');
    } catch (err) {
      alert(err.response?.data?.error || 'Checkout failed.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f7f8fc' }}>
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 800, fontSize: '18px' }}>
          <Sparkles size={20} color="#7c3aed" /> Toolsbar Store
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          {user ? (
            <>
              <Link to="/members-dashboard" className="btn btn-outline btn-sm">Members Dashboard</Link>
              {isAdmin && <Link to="/admin" className="btn btn-dark btn-sm"><ShieldCheck size={14} /> Admin CMS</Link>}
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">Sign In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </header>

      <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '52px 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <span className="pill pill-purple" style={{ marginBottom: '12px' }}>Flexible Membership Plans</span>
          <h1 style={{ fontSize: '38px', fontWeight: 800, color: '#111827', marginBottom: '10px' }}>
            Unlock All Tools & Protected Vaults
          </h1>
          <p style={{ color: '#6b7280', fontSize: '16px', maxWidth: '580px', margin: '0 auto 24px' }}>
            Instant automated provisioning powered by Clerk Auth & MongoDB.
          </p>

          {/* Coupon Bar */}
          <div style={{ display: 'inline-flex', gap: '8px', background: '#fff', padding: '6px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', alignItems: 'center', paddingLeft: '10px', gap: '6px' }}>
              <Tag size={15} color="#7c3aed" />
              <input
                placeholder="Promo code (e.g. WELCOME20)"
                value={couponCode}
                onChange={e => setCouponCode(e.target.value.toUpperCase())}
                style={{ border: 'none', outline: 'none', fontSize: '13.5px', width: '190px' }}
              />
            </div>
            <button onClick={checkCoupon} className="btn btn-dark btn-sm">Apply</button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          {products.map(p => (
            <div
              key={p._id}
              className="saas-card"
              style={{
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: p.isPopular ? '2px solid #7c3aed' : '1px solid #e5e7eb'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h3 style={{ fontSize: '19px', fontWeight: 800 }}>{p.title}</h3>
                  {p.isPopular && <span className="pill pill-purple">Popular</span>}
                </div>
                <p style={{ fontSize: '13.5px', color: '#6b7280', marginBottom: '18px', minHeight: '38px' }}>{p.description}</p>
                <div style={{ fontSize: '34px', fontWeight: 800, marginBottom: '20px' }}>
                  {p.price} <span style={{ fontSize: '15px', fontWeight: 600, color: '#6b7280' }}>{p.currency} / {p.billingInterval.toLowerCase()}</span>
                </div>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '9px', marginBottom: '24px' }}>
                  {(p.features || []).map((f, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px' }}>
                      <CheckCircle2 size={16} color="#10b981" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
              <button onClick={() => handleCheckout(p._id)} className={`btn ${p.isPopular ? 'btn-primary' : 'btn-dark'}`} style={{ width: '100%' }}>
                Subscribe Now <ArrowRight size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
