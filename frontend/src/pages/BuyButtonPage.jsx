import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Sparkles, CheckCircle2, Tag, Lock } from 'lucide-react';

export default function BuyButtonPage() {
  const { buttonId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [button, setButton] = useState(null);
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/client/buy-button/${buttonId}`)
      .then(res => setButton(res.data.button))
      .catch(() => setError('Checkout link is invalid or inactive.'))
      .finally(() => setLoading(false));
  }, [buttonId]);

  const applyCoupon = async () => {
    try {
      const res = await api.post('/client/coupons/validate', { code: coupon, productId: button.product._id });
      setDiscount(res.data.coupon);
    } catch (err) {
      alert(err.response?.data?.error || 'Invalid coupon.');
    }
  };

  const handlePay = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await api.post('/client/checkout', {
        productId: button.product._id,
        couponCode: discount?.code || '',
        paymentMethod: 'razorpay'
      });
      if (button.successUrl?.startsWith('http')) {
        window.location.href = button.successUrl;
      } else {
        navigate(button.successUrl || '/members-dashboard');
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Checkout failed.');
    }
  };

  if (loading) return <div style={{ padding: '80px', textAlign: 'center', color: '#6b7280' }}>Loading checkout...</div>;
  if (error || !button) return <div style={{ padding: '80px', textAlign: 'center', color: '#dc2626' }}>{error}</div>;

  const p = button.product;
  let finalPrice = p.price;
  if (discount) {
    finalPrice = discount.discountType === 'PERCENT'
      ? Math.max(0, p.price - (p.price * discount.discountValue) / 100)
      : Math.max(0, p.price - discount.discountValue);
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #130e24 0%, #2e1065 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="saas-card" style={{ width: '100%', maxWidth: '460px', padding: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#7c3aed', fontWeight: 800, fontSize: '14px', marginBottom: '12px' }}>
          <Sparkles size={16} /> Toolsbar Secure Checkout
        </div>
        <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '6px' }}>{p.title}</h2>
        <p style={{ fontSize: '13.5px', color: '#6b7280', marginBottom: '20px' }}>{p.description}</p>

        <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
          <div style={{ fontSize: '32px', fontWeight: 800 }}>
            {finalPrice.toFixed(2)} <span style={{ fontSize: '14px', color: '#6b7280' }}>{p.currency} / {p.billingInterval.toLowerCase()}</span>
          </div>
          {discount && <div style={{ fontSize: '12px', color: '#10b981', fontWeight: 600 }}>Coupon {discount.code} applied!</div>}
        </div>

        {(p.features || []).length > 0 && (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
            {p.features.map((f, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px' }}>
                <CheckCircle2 size={15} color="#10b981" /> {f}
              </li>
            ))}
          </ul>
        )}

        {button.allowCoupons && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
            <input className="input" placeholder="Promo code" value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())} />
            <button onClick={applyCoupon} className="btn btn-outline"><Tag size={14} /> Apply</button>
          </div>
        )}

        <button
          onClick={handlePay}
          className="btn"
          style={{ width: '100%', background: button.bgColor, color: button.textColor, borderRadius: `${button.borderRadius}px`, padding: '12px', fontSize: '15px' }}
        >
          <Lock size={15} /> {user ? button.buttonText : 'Sign in to Complete Checkout'}
        </button>

        <div style={{ textAlign: 'center', marginTop: '14px' }}>
          <Link to="/store" style={{ fontSize: '12.5px', color: '#6b7280' }}>Back to Storefront</Link>
        </div>
      </div>
    </div>
  );
}
