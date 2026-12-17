import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SignIn, SignUp } from '@clerk/react';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { isCrmHost, getStorefrontHref } from '../utils/domains';

const clerkAppearance = {
  variables: {
    colorPrimary: '#B8FF3B',
    colorBackground: '#131513',
    colorText: '#FFFFFF',
    colorTextSecondary: '#A1AA9F',
    colorInputBackground: '#0A0B0A',
    colorInputText: '#FFFFFF',
    colorNeutral: '#FFFFFF',
    borderRadius: '14px'
  },
  elements: {
    rootBox: {
      width: '100%',
      display: 'flex',
      justifyContent: 'center'
    },
    card: {
      backgroundColor: '#131513',
      border: '1px solid rgba(255,255,255,0.12)',
      boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
      color: '#FFFFFF'
    },
    headerTitle: {
      color: '#FFFFFF',
      fontWeight: 800
    },
    headerSubtitle: {
      color: '#A1AA9F'
    },
    identityPreviewText: {
      color: '#FFFFFF'
    },
    identityPreviewEditButton: {
      color: '#B8FF3B'
    },
    formFieldLabel: {
      color: '#E5E7EB',
      fontWeight: 600
    },
    formFieldInput: {
      backgroundColor: '#141714',
      color: '#FFFFFF',
      border: '1px solid rgba(255,255,255,0.24)'
    },
    otpCodeFieldInput: {
      backgroundColor: '#141714',
      color: '#FFFFFF',
      border: '1px solid rgba(255,255,255,0.28)',
      fontSize: '18px',
      fontWeight: 800,
      width: '44px',
      height: '48px',
      textAlign: 'center',
      padding: 0
    },
    formFieldInputShowPasswordButton: {
      color: '#A1AA9F'
    },
    formFieldAction: {
      color: '#B8FF3B'
    },
    formButtonPrimary: {
      backgroundColor: '#B8FF3B',
      color: '#0A0B0A',
      fontWeight: 800
    },
    alternativeMethodsBlockButton: {
      backgroundColor: '#0A0B0A',
      color: '#FFFFFF',
      border: '1px solid rgba(255,255,255,0.16)'
    },
    socialButtonsBlockButton: {
      backgroundColor: '#0A0B0A',
      color: '#FFFFFF',
      border: '1px solid rgba(255,255,255,0.16)'
    },
    socialButtonsBlockButtonText: {
      color: '#FFFFFF'
    },
    dividerLine: {
      backgroundColor: 'rgba(255,255,255,0.12)'
    },
    dividerText: {
      color: '#A1AA9F'
    },
    footer: {
      background: '#131513',
      borderTop: '1px solid rgba(255,255,255,0.08)'
    },
    footerActionText: {
      color: '#A1AA9F'
    },
    footerActionLink: {
      color: '#B8FF3B',
      fontWeight: 700
    }
  }
};

function AuthShell({ children, subtitle }) {
  const crmHost = isCrmHost();
  const homeHref = getStorefrontHref('/');
  const shellRef = useRef(null);

  useEffect(() => {
    const root = shellRef.current;
    if (!root) return;
    const hideDevBadge = () => {
      root.querySelectorAll('p, span, div').forEach((el) => {
        if (el.children.length === 0 && /^development mode$/i.test((el.textContent || '').trim())) {
          el.style.display = 'none';
        }
      });
    };
    hideDevBadge();
    const obs = new MutationObserver(hideDevBadge);
    obs.observe(root, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={shellRef} style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 50% 0%, rgba(184, 255, 59, 0.12) 0%, rgba(10, 11, 10, 1) 52%)',
      backgroundColor: '#0A0B0A',
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '28px 20px',
      fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      <div style={{ width: '100%', maxWidth: '430px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {crmHost ? (
          <a href={homeHref} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#9CA39C', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>
            <ArrowLeft size={14} /> ToolsBar.in
          </a>
        ) : (
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#9CA39C', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>
            <ArrowLeft size={14} /> Back to ToolsBar.in
          </Link>
        )}
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '11.5px',
          fontWeight: 700,
          color: '#B8FF3B',
          background: 'rgba(184, 255, 59, 0.1)',
          border: '1px solid rgba(184, 255, 59, 0.25)',
          padding: '4px 10px',
          borderRadius: '999px'
        }}>
          <ShieldCheck size={12} /> {crmHost ? 'CRM Admin Access' : 'Member Access'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 800, fontSize: '24px', letterSpacing: '-0.03em', marginBottom: '6px' }}>
        <span style={{ width: '10px', height: '10px', borderRadius: '999px', background: '#B8FF3B', boxShadow: '0 0 14px #B8FF3B' }} />
        {crmHost ? 'ToolsBar CRM' : 'ToolsBar.in'}
      </div>
      <p style={{ fontSize: '13.5px', color: '#9CA39C', marginBottom: '24px', textAlign: 'center' }}>{subtitle}</p>
      {typeof window !== 'undefined' && sessionStorage.getItem('toolsbar_security_alert') && (
        <div style={{
          width: '100%', maxWidth: '430px', marginBottom: '16px',
          background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.4)',
          color: '#FCA5A5', padding: '12px 14px', borderRadius: '12px', fontSize: '12.5px', fontWeight: 600
        }}>
          {sessionStorage.getItem('toolsbar_security_alert')}
        </div>
      )}
      <style>{`
        .cl-card, .cl-cardBox { background: #131513 !important; color: #FFFFFF !important; }
        .cl-headerTitle, .cl-identityPreviewText, .cl-socialButtonsBlockButtonText { color: #FFFFFF !important; }
        .cl-headerSubtitle, .cl-footerActionText, .cl-dividerText, .cl-formFieldHintText { color: #A1AA9F !important; }
        .cl-formFieldLabel { color: #E5E7EB !important; }
        .cl-formFieldInput,
        .cl-otpCodeFieldInput,
        .cl-otpCodeFieldInputs input,
        .cl-card input,
        .cl-rootBox input {
          background-color: #141714 !important;
          color: #FFFFFF !important;
          -webkit-text-fill-color: #FFFFFF !important;
          caret-color: #B8FF3B !important;
          border: 1px solid rgba(255,255,255,0.28) !important;
        }
        .cl-otpCodeFieldInputs {
          display: flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 8px !important;
          width: 100% !important;
        }
        .cl-otpCodeFieldInput,
        .cl-otpCodeFieldInputs input {
          width: 44px !important;
          min-width: 40px !important;
          max-width: 48px !important;
          height: 48px !important;
          flex: 0 0 44px !important;
          display: inline-flex !important;
          text-align: center !important;
          padding: 0 !important;
          border-radius: 10px !important;
          font-size: 20px !important;
          font-weight: 800 !important;
        }
        .cl-card input:-webkit-autofill,
        .cl-card input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 1000px #141714 inset !important;
          -webkit-text-fill-color: #FFFFFF !important;
        }
        .cl-formFieldInput::placeholder { color: #8A918A !important; opacity: 1 !important; }
        .cl-formResendCodeLink, .cl-formFieldAction { color: #B8FF3B !important; }
        .cl-formFieldErrorText, .cl-alertText { color: #FCA5A5 !important; }
        .cl-footer { background: #131513 !important; }
        .cl-internal-b3fm6y, .cl-footer > div:nth-child(2) { display: none !important; }
      `}</style>

      {children}
    </div>
  );
}

export function LoginPage() {
  const { isClerkEnabled, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const navigate = useNavigate();
  const crmHost = isCrmHost();

  const handleLocal = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const res = await login(email, password);
      const isAdminRole = ['SUPER_ADMIN', 'ADMIN'].includes(res.user.role);
      if (crmHost) {
        navigate(isAdminRole ? '/admin' : '/members-dashboard');
      } else {
        navigate(isAdminRole ? '/members-dashboard' : '/members-dashboard');
      }
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Login failed');
    }
  };

  return (
    <AuthShell subtitle={crmHost ? 'Sign in to ToolsBar Admin CRM & Update Panels' : 'Sign in to launch your 55+ SEO & AI tools'}>
      {isClerkEnabled ? (
        <SignIn
          routing="path"
          path="/login"
          signUpUrl="/register"
          fallbackRedirectUrl={crmHost ? '/admin' : '/members-dashboard'}
          appearance={clerkAppearance}
        />
      ) : (
        <div style={{
          width: '100%',
          maxWidth: '410px',
          padding: '28px',
          background: '#131513',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '20px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.55)'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '6px', color: '#FFFFFF' }}>Sign In</h2>
          <p style={{ fontSize: '12.5px', color: '#9CA39C', marginBottom: '18px' }}>
            Enter your account credentials to continue.
          </p>
          {err && (
            <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#FCA5A5', padding: '10px 12px', borderRadius: '10px', fontSize: '12.5px', marginBottom: '14px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <AlertCircle size={15} /> {err}
            </div>
          )}
          <form onSubmit={handleLocal} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              style={{ background: '#0A0B0A', border: '1px solid rgba(255,255,255,0.12)', color: '#FFFFFF', borderRadius: '12px', padding: '11px 14px', fontSize: '14px', outline: 'none' }}
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <input
              style={{ background: '#0A0B0A', border: '1px solid rgba(255,255,255,0.12)', color: '#FFFFFF', borderRadius: '12px', padding: '11px 14px', fontSize: '14px', outline: 'none' }}
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button
              type="submit"
              style={{ marginTop: '4px', background: '#B8FF3B', color: '#0A0B0A', border: 'none', borderRadius: '999px', padding: '12px 18px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              Sign In
            </button>
          </form>
          <div style={{ marginTop: '16px', fontSize: '13px', textAlign: 'center', color: '#9CA39C' }}>
            New here? <Link to="/register" style={{ color: '#B8FF3B', fontWeight: 700, textDecoration: 'none' }}>Create account</Link>
          </div>
        </div>
      )}
    </AuthShell>
  );
}

export function RegisterPage() {
  const { isClerkEnabled, register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const navigate = useNavigate();
  const crmHost = isCrmHost();

  const handleLocal = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await register(email, password, name);
      navigate('/members-dashboard');
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <AuthShell subtitle="Create your ToolsBar.in account to unlock memberships & tools">
      {isClerkEnabled ? (
        <SignUp
          routing="path"
          path="/register"
          signInUrl="/login"
          fallbackRedirectUrl={crmHost ? '/admin' : '/members-dashboard'}
          appearance={clerkAppearance}
        />
      ) : (
        <div style={{
          width: '100%',
          maxWidth: '410px',
          padding: '28px',
          background: '#131513',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '20px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.55)'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '6px', color: '#FFFFFF' }}>Create Account</h2>
          <p style={{ fontSize: '12.5px', color: '#9CA39C', marginBottom: '18px' }}>Join ToolsBar.in to access memberships &amp; tools.</p>
          {err && (
            <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#FCA5A5', padding: '10px 12px', borderRadius: '10px', fontSize: '12.5px', marginBottom: '14px' }}>{err}</div>
          )}
          <form onSubmit={handleLocal} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              style={{ background: '#0A0B0A', border: '1px solid rgba(255,255,255,0.12)', color: '#FFFFFF', borderRadius: '12px', padding: '11px 14px', fontSize: '14px', outline: 'none' }}
              required
              placeholder="Full Name"
              value={name}
              onChange={e => setName(e.target.value)}
            />
            <input
              style={{ background: '#0A0B0A', border: '1px solid rgba(255,255,255,0.12)', color: '#FFFFFF', borderRadius: '12px', padding: '11px 14px', fontSize: '14px', outline: 'none' }}
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <input
              style={{ background: '#0A0B0A', border: '1px solid rgba(255,255,255,0.12)', color: '#FFFFFF', borderRadius: '12px', padding: '11px 14px', fontSize: '14px', outline: 'none' }}
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button
              type="submit"
              style={{ marginTop: '4px', background: '#B8FF3B', color: '#0A0B0A', border: 'none', borderRadius: '999px', padding: '12px 18px', fontWeight: 800, fontSize: '14px', cursor: 'pointer' }}
            >
              Create Account
            </button>
          </form>
          <div style={{ marginTop: '16px', fontSize: '13px', textAlign: 'center', color: '#9CA39C' }}>
            Already have an account? <Link to="/login" style={{ color: '#B8FF3B', fontWeight: 700, textDecoration: 'none' }}>Sign in</Link>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
