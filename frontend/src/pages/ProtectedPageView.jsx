import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { Lock, ArrowLeft, ShieldCheck } from 'lucide-react';

export default function ProtectedPageView() {
  const { slug } = useParams();
  const [resource, setResource] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/client/pages/${slug}`)
      .then(res => setResource(res.data.resource))
      .catch(err => setError(err.response?.data?.error || 'You do not have access to this protected page.'))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div style={{ minHeight: '100vh', background: '#f7f8fc', padding: '32px 20px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <Link to="/portal" className="btn btn-outline btn-sm"><ArrowLeft size={14} /> Back to Member Portal</Link>
          <span className="pill pill-green"><ShieldCheck size={12} /> Protected Content</span>
        </div>

        {loading ? (
          <div className="saas-card" style={{ padding: '48px', textAlign: 'center', color: '#6b7280' }}>Verifying membership entitlement...</div>
        ) : error ? (
          <div className="saas-card" style={{ padding: '48px', textAlign: 'center' }}>
            <Lock size={34} color="#ef4444" style={{ margin: '0 auto 12px' }} />
            <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>Access Restricted</h2>
            <p style={{ color: '#6b7280', marginBottom: '20px' }}>{error}</p>
            <Link to="/store" className="btn btn-primary">Upgrade Membership</Link>
          </div>
        ) : (
          <div className="saas-card" style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '8px' }}>{resource.title}</h1>
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '24px', borderBottom: '1px solid #e5e7eb', paddingBottom: '16px' }}>
              {resource.description}
            </p>
            <div style={{ fontSize: '15px', lineHeight: 1.7, whiteSpace: 'pre-wrap' }} dangerouslySetInnerHTML={{ __html: resource.payload }} />
          </div>
        )}
      </div>
    </div>
  );
}
