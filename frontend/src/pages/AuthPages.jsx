import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SignIn, SignUp } from '@clerk/react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, AlertCircle } from 'lucide-react';

export function LoginPage() {
  const { isClerkEnabled, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const navigate = useNavigate();

  const handleLocal = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const res = await login(email, password);
      navigate(['SUPER_ADMIN', 'ADMIN'].includes(res.user.role) ? '/admin' : '/members-dashboard');
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #130e24 0%, #2e1065 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#fff', fontWeight: 800, fontSize: '22px', marginBottom: '24px' }}>
        <Sparkles size={22} color="#a78bfa" /> Toolsbar CMS
      </div>

      {isClerkEnabled ? (
        <SignIn routing="path" path="/login" signUpUrl="/register" fallbackRedirectUrl="/members-dashboard" />
      ) : (
        <div className="saas-card" style={{ width: '100%', maxWidth: '410px', padding: '30px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '6px' }}>Sign In (Preview Mode)</h2>
          <p style={{ fontSize: '12.5px', color: '#6b7280', marginBottom: '18px' }}>
            Add <code>VITE_CLERK_PUBLISHABLE_KEY</code> in <code>frontend/.env</code> to activate Clerk Auth.
          </p>
          {err && (
            <div style={{ background: '#fef2f2', color: '#dc2626', padding: '9px 12px', borderRadius: '8px', fontSize: '12.5px', marginBottom: '14px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <AlertCircle size={15} /> {err}
            </div>
          )}
          <form onSubmit={handleLocal} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input className="input" type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
            <input className="input" type="password" required placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
            <button type="submit" className="btn btn-primary">Sign In</button>
          </form>
          <div style={{ marginTop: '16px', fontSize: '13px', textAlign: 'center', color: '#6b7280' }}>
            New here? <Link to="/register" style={{ color: '#7c3aed', fontWeight: 600 }}>Create account</Link>
          </div>
          <div style={{ marginTop: '14px', padding: '10px', background: '#f9fafb', borderRadius: '8px', fontSize: '11.5px', color: '#6b7280' }}>
            Seeded Admin: <code>admin@toolsbar.com</code> / <code>Admin@12345</code>
          </div>
        </div>
      )}
    </div>
  );
}

export function RegisterPage() {
  const { isClerkEnabled, register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const navigate = useNavigate();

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
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #130e24 0%, #2e1065 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#fff', fontWeight: 800, fontSize: '22px', marginBottom: '24px' }}>
        <Sparkles size={22} color="#a78bfa" /> Toolsbar CMS
      </div>

      {isClerkEnabled ? (
        <SignUp routing="path" path="/register" signInUrl="/login" fallbackRedirectUrl="/members-dashboard" />
      ) : (
        <div className="saas-card" style={{ width: '100%', maxWidth: '410px', padding: '30px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '6px' }}>Create Account</h2>
          <p style={{ fontSize: '12.5px', color: '#6b7280', marginBottom: '18px' }}>Join Toolsbar to access memberships & tools.</p>
          {err && (
            <div style={{ background: '#fef2f2', color: '#dc2626', padding: '9px 12px', borderRadius: '8px', fontSize: '12.5px', marginBottom: '14px' }}>{err}</div>
          )}
          <form onSubmit={handleLocal} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input className="input" required placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} />
            <input className="input" type="email" required placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
            <input className="input" type="password" required minLength={6} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
            <button type="submit" className="btn btn-primary">Create Account</button>
          </form>
          <div style={{ marginTop: '16px', fontSize: '13px', textAlign: 'center', color: '#6b7280' }}>
            Already have an account? <Link to="/login" style={{ color: '#7c3aed', fontWeight: 600 }}>Sign in</Link>
          </div>
        </div>
      )}
    </div>
  );
}
