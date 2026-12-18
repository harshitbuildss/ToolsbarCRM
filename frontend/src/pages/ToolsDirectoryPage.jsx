import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ToolIconBadge } from '../utils/toolIcons';
import PaymentSlideTray from '../components/PaymentSlideTray';
import { ArrowLeft, ArrowRight, Check, Layers, Search, Sparkles } from 'lucide-react';
import '../styles/landing.css';

export default function ToolsDirectoryPage() {
  const [products, setProducts] = useState(() => {
    try {
      const cached = localStorage.getItem('toolsbar_storefront_cache_v2');
      return cached ? JSON.parse(cached).products || [] : [];
    } catch { return []; }
  });
  const [universalQrUrl, setUniversalQrUrl] = useState(() => {
    try { return JSON.parse(localStorage.getItem('toolsbar_storefront_cache_v2') || '{}').universalQrUrl || ''; } catch { return ''; }
  });
  const [universalUpiId, setUniversalUpiId] = useState(() => {
    try { return JSON.parse(localStorage.getItem('toolsbar_storefront_cache_v2') || '{}').universalUpiId || ''; } catch { return ''; }
  });
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [trayItem, setTrayItem] = useState(null);
  const [checkingOutId, setCheckingOutId] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/client/products').then((res) => {
      if (Array.isArray(res.data?.products)) {
        setProducts(res.data.products);
        setUniversalQrUrl(res.data.universalQrUrl || '');
        setUniversalUpiId(res.data.universalUpiId || '');
        try {
          localStorage.setItem('toolsbar_storefront_cache_v2', JSON.stringify({
            products: res.data.products,
            universalQrUrl: res.data.universalQrUrl || '',
            universalUpiId: res.data.universalUpiId || ''
          }));
        } catch {}
      }
    }).catch(() => {});
  }, []);

  const packages = useMemo(
    () => products.filter((p) => p.isBundle || p.displayType === 'PACKAGE' || p.displayType === 'BOTH'),
    [products]
  );

  const individualTools = useMemo(() => {
    const tools = products.filter((p) => !p.isBundle);
    return tools.length ? tools : products;
  }, [products]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(individualTools.map((t) => t.category).filter(Boolean)));
    return ['All', ...cats];
  }, [individualTools]);

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return individualTools.filter((t) => {
      const matchCat = activeCategory === 'All' || t.category === activeCategory;
      const matchSearch = !q || (t.title || '').toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [individualTools, activeCategory, search]);

  const openBuyTray = (p) => {
    setTrayItem({
      productId: p._id,
      title: p.title,
      category: p.category,
      isBundle: Boolean(p.isBundle),
      description: p.description,
      price: Number(p.price || 0),
      finalPrice: Number(p.price || 0),
      currency: p.currency || 'INR',
      billingInterval: p.billingInterval || 'MONTH',
      features: p.features || [],
      bundledProducts: p.bundledProducts || [],
      protectedResources: p.protectedResources || [],
      paymentLink: p.paymentLink || '',
      customQrCodeUrl: p.customQrCodeUrl || ''
    });
  };

  const handleCheckout = async (productId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setCheckingOutId(productId);
    try {
      await api.post('/client/checkout', { productId, paymentMethod: 'razorpay' });
      navigate('/members-dashboard');
    } catch (err) {
      alert(err.response?.data?.error || 'Could not complete checkout.');
    } finally {
      setCheckingOutId(null);
    }
  };

  return (
    <div className="tb-root">
      <div className="tb-bg-stage" aria-hidden="true">
        <div className="tb-orb-lime-top" />
        <div className="tb-grid-overlay" />
      </div>

      <header className="tb-nav">
        <div className="tb-nav-inner">
          <Link to="/" className="tb-logo" style={{ textDecoration: 'none', color: '#FFFFFF' }}>
            <ArrowLeft size={16} /> Back to ToolsBar.in
          </Link>
          <div className="tb-nav-actions">
            {user ? (
              <Link to="/members-dashboard" className="tb-btn tb-btn-lime tb-btn-sm">Members Dashboard</Link>
            ) : (
              <Link to="/login" className="tb-btn tb-btn-lime tb-btn-sm">Member Login</Link>
            )}
          </div>
        </div>
      </header>

      <main className="tb-container" style={{ position: 'relative', zIndex: 2, paddingTop: '40px', paddingBottom: '80px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '18px', marginBottom: '28px' }}>
          <div>
            <div className="tb-eyebrow"><span className="tb-lime-dot" /> Full CRM Directory</div>
            <h1 className="tb-section-title">All 55+ SEO &amp; AI Cloud Tools</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div className="tb-tabs" role="tablist">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`tb-tab ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div style={{ position: 'relative' }}>
              <Search size={15} color="#6E736E" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                className="tb-search-input"
                placeholder="Search any tool..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="tb-grid-5" style={{ marginBottom: '64px' }}>
          {filteredTools.map((tool) => (
            <div key={tool._id} className="tb-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <ToolIconBadge name={tool.title} category={tool.category} size={40} iconSize={19} radius={11} />
                  <span className="tb-mono" style={{ fontSize: '10px', color: 'var(--tb-lime)', fontWeight: 700 }}>● LIVE</span>
                </div>
                <h3 style={{ fontSize: '14.5px', fontWeight: 800, color: '#FFFFFF', marginBottom: '4px' }}>{tool.title}</h3>
                <p style={{ fontSize: '12px', color: 'var(--tb-text-muted)', lineHeight: 1.45 }}>
                  {tool.description || 'Instant 1-click access synced from CRM.'}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px solid var(--tb-border)' }}>
                <span style={{ fontSize: '13.5px', fontWeight: 800, color: '#FFFFFF' }}>
                  ₹{Number(tool.price || 0).toLocaleString('en-IN')}
                </span>
                <button type="button" onClick={() => openBuyTray(tool)} className="tb-btn tb-btn-lime tb-btn-sm" style={{ padding: '6px 12px', fontSize: '11.5px' }}>
                  Buy Now <ArrowRight size={11} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {packages.length > 0 && (
          <section>
            <div style={{ marginBottom: '22px' }}>
              <div className="tb-eyebrow"><Layers size={12} color="#B8FF3B" /> All-In-One Bundles</div>
              <h2 className="tb-section-title">Bundle Packages</h2>
            </div>
            <div className="tb-grid-3">
              {packages.map((p) => (
                <div key={p._id} className={`tb-ref-plan-card ${p.isPopular ? 'popular' : ''}`}>
                  <div className="tb-ref-plan-top">
                    <span className="tb-ref-plan-pill">{p.isPopular ? 'Most Popular' : p.isBundle ? 'Bundle Package' : p.category}</span>
                    <div className="tb-ref-plan-price-row">
                      <span className="tb-ref-plan-price">₹{Number(p.price || 0).toLocaleString('en-IN')}</span>
                      <span className="tb-ref-plan-interval">/{(p.billingInterval || 'month').toLowerCase()}</span>
                    </div>
                  </div>
                  <div className="tb-ref-plan-body">
                    <h3 className="tb-ref-plan-title">{p.title}</h3>
                    <p className="tb-ref-plan-sub">{p.description}</p>
                    <button type="button" onClick={() => openBuyTray(p)} className={`tb-ref-plan-btn ${p.isPopular ? 'lime' : ''}`}>
                      Buy Now <ArrowRight size={15} />
                    </button>
                    <ul className="tb-ref-plan-list">
                      {(p.features || []).map((feat, i) => (
                        <li key={i}><Check size={14} color="#B8FF3B" style={{ flexShrink: 0 }} /><span>{feat}</span></li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <PaymentSlideTray
        open={Boolean(trayItem)}
        item={trayItem}
        universalQrUrl={universalQrUrl}
        universalUpiId={universalUpiId}
        checkingOut={Boolean(trayItem?.productId && checkingOutId === trayItem.productId)}
        onInstantCheckout={handleCheckout}
        onClose={() => setTrayItem(null)}
        user={user}
      />
    </div>
  );
}
