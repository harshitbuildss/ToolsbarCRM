import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { Lock, ArrowLeft, ShieldCheck } from 'lucide-react';

export default function ProtectedPageView() {
  const { slug } = useParams();
  const [resource, setResource] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [bridgeProduct, setBridgeProduct] = useState(null);

  useEffect(() => {
    const onMsg = (e) => {
      if (e.data?.type === 'TOOLSBAR_ACCESS_TOOL' && e.data?.productName) {
        setBridgeProduct(e.data.productName);
        setTimeout(() => {
          const el = document.getElementById('toolsbar-parent-bridge-btn');
          if (el) el.click();
        }, 30);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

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
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#070709', color: '#a1a1aa' }}>
        Verifying membership entitlement...
      </div>
    );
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

  const isHtml =
    resource.template === 'full-html' ||
    !resource.displayInsideLayout ||
    /<!doctype html|<html|<style|<div/i.test(resource.payload || '');

  // If parent window already detected ToolsBar extension, forward toolsbar="active" into srcDoc immediately
  const extDetectedOnParent =
    typeof document !== 'undefined' &&
    (document.body?.getAttribute('toolsbar') === 'active' ||
      document.documentElement?.getAttribute('data-toolsbar-extension') === 'active');

  // Normalize any legacy hubskit links/emails to ToolsBar routes & connectoolsbar@gmail.com
  const sanitizedPayload = (resource.payload || '')
    .replace(/https?:\/\/[^"'\s]*hubskit\.com[^"'\s]*/gi, '/download-extension')
    .replace(/admin@(hubskit\.com|groupbuyseotools\.store)/gi, 'connectoolsbar@gmail.com');

  const bridgeScript = `<script>
    if(${extDetectedOnParent}){if(document.body)document.body.setAttribute('toolsbar','active');}
    document.addEventListener('click', function(e){
      var b = e.target.closest('.access_btn');
      if(!b) return;
      var pn = b.getAttribute('data-productname');
      if(pn && typeof chrome === 'undefined'){
        window.parent.postMessage({ type: 'TOOLSBAR_ACCESS_TOOL', productName: pn }, '*');
      }
    });
  </script>`;

  const htmlPayload = `${sanitizedPayload}${bridgeScript}`;

  if (isHtml) {
    return (
      <div style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', background: '#fff', overflow: 'hidden' }}>
        <button
          id="toolsbar-parent-bridge-btn"
          className="access_btn"
          data-productname={bridgeProduct || ''}
          data-token={localStorage.getItem('toolsbar_clerk_token') || localStorage.getItem('toolsbar_token') || ''}
          style={{ display: 'none' }}
        />
        {resource.displayInsideLayout && (
          <div style={{ position: 'fixed', top: '14px', left: '14px', zIndex: 50, display: 'flex', gap: '8px' }}>
            <Link to="/members-dashboard" className="btn btn-dark btn-sm" style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.25)' }}>
              <ArrowLeft size={14} /> Tools Dashboard
            </Link>
          </div>
        )}
        <iframe
          title={resource.title}
          srcDoc={htmlPayload}
          style={{ width: '100vw', height: '100vh', border: 'none', display: 'block' }}
        />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', width: '100vw', background: '#f7f8fc', padding: '24px 20px' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <Link to="/members-dashboard" className="btn btn-outline btn-sm"><ArrowLeft size={14} /> Back to Tools Dashboard</Link>
          <span className="pill pill-green"><ShieldCheck size={12} /> Protected Content</span>
        </div>

        <div className="saas-card" style={{ padding: '32px', minHeight: 'calc(100vh - 100px)' }}>
          <h1 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '8px' }}>{resource.title}</h1>
          {resource.description && (
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px', borderBottom: '1px solid #e5e7eb', paddingBottom: '14px' }}>
              {resource.description}
            </p>
          )}
          <div style={{ fontSize: '15px', lineHeight: 1.7, whiteSpace: 'pre-wrap' }} dangerouslySetInnerHTML={{ __html: resource.payload }} />
        </div>
      </div>
    </div>
  );
}
