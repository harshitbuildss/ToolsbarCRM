import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { Lock, ArrowLeft, ShieldCheck } from 'lucide-react';

export default function ProtectedPageView() {
  const { slug } = useParams();
  const [resource, setResource] = useState(() => {
    try {
      const cached = sessionStorage.getItem(`toolsbar_page_${slug}`);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(() => !sessionStorage.getItem(`toolsbar_page_${slug}`));

  const iframeRef = React.useRef(null);
  const [launchError, setLaunchError] = useState('');
  const [extActive, setExtActive] = useState(() =>
    typeof document !== 'undefined' &&
    document.documentElement?.getAttribute('data-toolsbar-security') !== 'blocked' &&
    document.documentElement?.getAttribute('data-toolsbar-v4') === 'active'
  );

  useEffect(() => {
    const syncExt = (ev) => {
      if (ev?.detail?.version && ev.detail.version !== '4.0.0') return;
      if (document.documentElement?.getAttribute('data-toolsbar-v4') !== 'active') return;
      setExtActive(true);
      try {
        iframeRef.current?.contentWindow?.postMessage({ type: 'TOOLSBAR_SET_ACTIVE' }, '*');
      } catch {}
    };
    window.addEventListener('toolsbar:active', syncExt);

    const onResult = (e) => {
      if (e.detail && !e.detail.success && e.detail.error) {
        setLaunchError(e.detail.error);
        setTimeout(() => setLaunchError(''), 6000);
      }
      try {
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'TOOLSBAR_ACCESS_RESULT', ...(e.detail || {}) },
          '*'
        );
      } catch {}
    };
    window.addEventListener('toolsbar:access-result', onResult);

    const onMsg = async (e) => {
      if (e.data?.type === 'TOOLSBAR_ACCESS_TOOL' && e.data?.productName) {
        const el = document.getElementById('toolsbar-parent-bridge-btn');
        if (!el) return;
        let freshToken = '';
        if (window.Clerk?.session?.getToken) {
          try {
            freshToken = (await window.Clerk.session.getToken()) || '';
            if (freshToken) localStorage.setItem('toolsbar_clerk_token', freshToken);
          } catch {}
        }
        if (!freshToken) {
          freshToken = localStorage.getItem('toolsbar_clerk_token') || localStorage.getItem('toolsbar_token') || '';
        }
        el.setAttribute('data-productname', e.data.productName);
        el.setAttribute('data-token', freshToken);
        el.classList.remove('loading', 'completed', 'failed');
        el.disabled = false;
        el.click();
      }
    };
    window.addEventListener('message', onMsg);
    return () => {
      window.removeEventListener('toolsbar:active', syncExt);
      window.removeEventListener('toolsbar:access-result', onResult);
      window.removeEventListener('message', onMsg);
    };
  }, []);

  useEffect(() => {
    let lastVersion = '';
    const loadPage = (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      api.get(`/client/pages/${slug}`)
        .then(res => {
          setResource(res.data.resource);
          setError('');
          try { sessionStorage.setItem(`toolsbar_page_${slug}`, JSON.stringify(res.data.resource)); } catch {}
        })
        .catch(err => {
          try { sessionStorage.removeItem(`toolsbar_page_${slug}`); } catch {}
          const redirect = err.response?.data?.noAccessUrl;
          if (redirect) {
            window.location.href = redirect;
            return;
          }
          setError(err.response?.data?.error || 'You do not have access to this protected page.');
        })
        .finally(() => {
          if (showSpinner) setLoading(false);
        });
    };
    loadPage(!resource);

    const checkSync = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await api.get('/client/sync-version');
        const nextVer = res.data?.version || '';
        if (nextVer && lastVersion && nextVer !== lastVersion) {
          lastVersion = nextVer;
          loadPage(false);
        } else if (nextVer && !lastVersion) {
          lastVersion = nextVer;
        }
      } catch {}
    };

    checkSync();
    const timer = setInterval(checkSync, 30000);
    window.addEventListener('focus', checkSync);
    let bc = null;
    try {
      bc = new BroadcastChannel('toolsbar_sync');
      bc.onmessage = () => loadPage(false);
    } catch {}

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkSync);
      if (bc) bc.close();
    };
  }, [slug]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#07080d' }}>
        <div style={{ width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.12)', borderTopColor: '#8b5cf6', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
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

  // If parent window detected ToolsBar v4.0.0 extension, forward toolsbar="active" into srcDoc immediately
  const extDetectedOnParent =
    extActive ||
    (typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-toolsbar-security') !== 'blocked' &&
      document.documentElement?.getAttribute('data-toolsbar-v4') === 'active');

  // Normalize any legacy hubskit links/emails to ToolsBar routes & connectoolsbar@gmail.com
  const sanitizedPayload = (resource.payload || '')
    .replace(/https?:\/\/[^"'\s]*hubskit\.com[^"'\s]*/gi, '/download-extension')
    .replace(/admin@(hubskit\.com|groupbuyseotools\.store)/gi, 'connectoolsbar@gmail.com');

  const bridgeScript = `<script>
    (function(){
      function markActive(){
        if(document.body) document.body.setAttribute('toolsbar','active');
      }
      if(${extDetectedOnParent}) markActive();
      window.addEventListener('message', function(ev){
        if(!ev.data) return;
        if(ev.data.type === 'TOOLSBAR_SET_ACTIVE') markActive();
        if(ev.data.type === 'TOOLSBAR_ACCESS_RESULT'){
          var btns = document.querySelectorAll('.access_btn');
          btns.forEach(function(b){
            if(!b.classList.contains('loading')) return;
            b.classList.remove('loading');
            if(ev.data.success){
              b.classList.add('completed');
              setTimeout(function(){ b.classList.remove('completed'); b.disabled = false; }, 2000);
            } else {
              b.classList.add('failed');
              if(ev.data.error) b.title = ev.data.error;
              setTimeout(function(){ b.classList.remove('failed'); b.disabled = false; }, 2500);
            }
          });
        }
      });
      document.addEventListener('click', function(e){
        var b = e.target.closest('.access_btn');
        if(!b) return;
        if(b.classList.contains('loading') || b.classList.contains('completed')) return;
        var pn = b.getAttribute('data-productname');
        if(!pn) return;
        b.classList.remove('failed','completed');
        b.classList.add('loading');
        b.disabled = true;
        window.parent.postMessage({ type: 'TOOLSBAR_ACCESS_TOOL', productName: pn }, '*');
      });
    })();
  </script>`;

  const htmlPayload = `${sanitizedPayload}${bridgeScript}`;

  if (isHtml) {
    return (
      <div style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', background: '#fff', overflow: 'hidden' }}>
        <button
          id="toolsbar-parent-bridge-btn"
          className="access_btn"
          data-productname=""
          data-token=""
          style={{ display: 'none' }}
        />
        {resource.displayInsideLayout && (
          <div style={{ position: 'fixed', top: '14px', left: '14px', zIndex: 50, display: 'flex', gap: '8px' }}>
            <Link to="/members-dashboard" className="btn btn-dark btn-sm" style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.25)' }}>
              <ArrowLeft size={14} /> Tools Dashboard
            </Link>
          </div>
        )}
        {launchError && (
          <div style={{
            position: 'fixed', top: '16px', right: '16px', zIndex: 100,
            background: '#dc2626', color: '#fff', padding: '12px 18px',
            borderRadius: '10px', fontSize: '13px', fontWeight: 600,
            boxShadow: '0 10px 25px rgba(0,0,0,0.35)', maxWidth: '380px'
          }}>
            Launch Error: {launchError}
          </div>
        )}
        <iframe
          ref={iframeRef}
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
