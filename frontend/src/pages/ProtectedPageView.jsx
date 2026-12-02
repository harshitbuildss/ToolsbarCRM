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
      .catch(err => {
        const redirect = err.response?.data?.noAccessUrl;
        if (redirect) {
          window.location.href = redirect;
          return;
        }
        setError(err.response?.data?.error || 'You do not have access to this protected page.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>Verifying membership entitlement...</div>;
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', background: '#f7f8fc', padding: '40px 20px' }}>
        <div className="saas-card" style={{ maxWidth: '520px', margin: '40px auto', padding: '42px', textAlign: 'center' }}>
          <Lock size={34} color="#ef4444" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>Access Restricted</h2>
          <p style={{ color: '#6b7280', marginBottom: '20px' }}>{error}</p>
          <Link to="/store" className="btn btn-primary">Upgrade Membership</Link>
        </div>
      </div>
    );
  }

  const isFullHtml = resource.template === 'full-html' || !resource.displayInsideLayout || /<!doctype html|<html/i.test(resource.payload || '');

  if (!resource.displayInsideLayout) {
    return (
      <iframe
        title={resource.title}
        srcDoc={resource.payload}
        style={{ width: '100%', height: '100vh', border: 'none', display: 'block' }}
      />
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f7f8fc', padding: '24px 16px' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <Link to="/portal" className="btn btn-outline btn-sm"><ArrowLeft size={14} /> Back to Member Portal</Link>
          <span className="pill pill-green"><ShieldCheck size={12} /> Protected Content</span>
        </div>

        <div className="saas-card" style={{ padding: isFullHtml ? '0' : '28px', overflow: 'hidden' }}>
          {isFullHtml ? (
            <iframe
              title={resource.title}
              srcDoc={resource.payload}
              style={{ width: '100%', minHeight: '80vh', border: 'none', display: 'block' }}
            />
          ) : (
            <>
              <h1 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '8px' }}>{resource.title}</h1>
              {resource.description && (
                <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px', borderBottom: '1px solid #e5e7eb', paddingBottom: '14px' }}>
                  {resource.description}
                </p>
              )}
              <div style={{ fontSize: '15px', lineHeight: 1.7, whiteSpace: 'pre-wrap' }} dangerouslySetInnerHTML={{ __html: resource.payload }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
