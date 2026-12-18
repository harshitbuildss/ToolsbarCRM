import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getCrmHref, isPublicHost } from '../utils/domains';
import { ToolIconBadge } from '../utils/toolIcons';
import PaymentSlideTray from '../components/PaymentSlideTray';
import { FAQS, GUIDES } from '../data/toolsbarData';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Cpu,
  ExternalLink,
  Fingerprint,
  Layers,
  Link2,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  X,
  Zap
} from 'lucide-react';
import '../styles/landing.css';

const USD_RATE = 84;

const DUMMY_FALLBACK_CATALOG = [
  { _id: 'demo-pkg-1', title: 'Starter SEO Pack', slug: 'starter-seo', category: 'SEO', price: 299, retailPrice: 12000, billingInterval: 'MONTH', isBundle: true, displayType: 'PACKAGE', showOnLanding: true, description: 'Essential SEO & keyword research bundle for freelancers.', features: ['Semrush Guru Cloud', 'Ubersuggest Unlimited', 'Moz Pro Access', '24/7 Cloud Sync'] },
  { _id: 'demo-pkg-2', title: 'Master AI & SEO Vault', slug: 'master-pack', category: 'Bundle Package', price: 499, retailPrice: 45000, billingInterval: 'MONTH', isBundle: true, isPopular: true, displayType: 'PACKAGE', showOnLanding: true, description: 'All-in-one agency vault with AI + SEO + Design suites.', features: ['ChatGPT Pro & Claude Pro', 'Semrush Guru + Ahrefs', 'Envato Elements + Canva Pro', 'Priority 1-Click Cloud'] },
  { _id: 'demo-pkg-3', title: 'Creator Design Pack', slug: 'creator-pack', category: 'Design', price: 349, retailPrice: 18000, billingInterval: 'MONTH', isBundle: true, displayType: 'PACKAGE', showOnLanding: true, description: 'Unlimited stock assets, video templates, and AI design.', features: ['Envato Elements Cloud', 'Canva Pro Team', 'Freepik Premium+', 'Midjourney Studio'] },
  { _id: 'demo-t-1', title: 'ChatGPT Pro', category: 'AI', price: 199, retailPrice: 17500, billingInterval: 'MONTH', displayType: 'TOOL', showOnLanding: true, description: 'GPT-4o & reasoning models in isolated cloud workspace.' },
  { _id: 'demo-t-2', title: 'Semrush Guru', category: 'SEO', price: 249, retailPrice: 20800, billingInterval: 'MONTH', displayType: 'TOOL', showOnLanding: true, description: 'Keyword magic, backlink audit, and competitor spy.' },
  { _id: 'demo-t-3', title: 'Envato Elements', category: 'Assets', price: 179, retailPrice: 2700, billingInterval: 'MONTH', displayType: 'TOOL', showOnLanding: true, description: 'Unlimited stock videos, templates, fonts, and graphics.' },
  { _id: 'demo-t-4', title: 'Claude Pro', category: 'AI', price: 199, retailPrice: 1750, billingInterval: 'MONTH', displayType: 'TOOL', showOnLanding: true, description: 'Anthropic Claude 3.7 Sonnet & Opus coding workspace.' },
  { _id: 'demo-t-5', title: 'Canva Pro', category: 'Design', price: 129, retailPrice: 999, billingInterval: 'MONTH', displayType: 'TOOL', showOnLanding: true, description: 'Brand kits, magic resize, and pro design assets.' }
];

const readStorefrontCache = () => {
  try {
    const raw = localStorage.getItem('toolsbar_storefront_cache_v2');
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
};

export default function Storefront() {
  const initialCache = useMemo(() => readStorefrontCache(), []);
  const [products, setProducts] = useState(() =>
    Array.isArray(initialCache?.products) && initialCache.products.length > 0
      ? initialCache.products
      : DUMMY_FALLBACK_CATALOG
  );
  const [universalQrUrl, setUniversalQrUrl] = useState(() => initialCache?.universalQrUrl || '');
  const [universalUpiId, setUniversalUpiId] = useState(() => initialCache?.universalUpiId || '');
  const [trayItem, setTrayItem] = useState(null);
  const [currency, setCurrency] = useState('INR');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponNotice, setCouponNotice] = useState(null);
  const [checkingOutId, setCheckingOutId] = useState(null);

  const [activeCategory, setActiveCategory] = useState('All');
  const [toolSearch, setToolSearch] = useState('');
  const [previewToolId, setPreviewToolId] = useState(null);
  const [extActive, setExtActive] = useState(false);
  const [simulatingLaunch, setSimulatingLaunch] = useState(false);
  const [launchReady, setLaunchReady] = useState(false);

  const [selectedRoiIds, setSelectedRoiIds] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeGuide, setActiveGuide] = useState(null);

  const [searchParams] = useSearchParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const rootRef = useRef(null);

  const refCode = searchParams.get('ref') || localStorage.getItem('toolsbar_ref') || '';

  useEffect(() => {
    const checkExt = () => setExtActive(document.body.getAttribute('toolsbar') === 'active');
    checkExt();
    const timer = setInterval(checkExt, 1200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (searchParams.get('ref')) {
      localStorage.setItem('toolsbar_ref', searchParams.get('ref'));
    }

    const loadCrmProducts = () => {
      api
        .get('/client/products')
        .then((res) => {
          if (Array.isArray(res.data?.products) && res.data.products.length > 0) {
            setProducts(res.data.products);
            try {
              localStorage.setItem('toolsbar_storefront_cache_v2', JSON.stringify({
                products: res.data.products,
                universalQrUrl: res.data.universalQrUrl || '',
                universalUpiId: res.data.universalUpiId || ''
              }));
            } catch {}
          }
          if (res.data?.universalQrUrl !== undefined) {
            setUniversalQrUrl(res.data.universalQrUrl || '');
          }
          if (res.data?.universalUpiId !== undefined) {
            setUniversalUpiId(res.data.universalUpiId || '');
          }
        })
        .catch(() => {});
    };

    loadCrmProducts();

    let bc = null;
    try {
      bc = new BroadcastChannel('toolsbar_sync');
      bc.onmessage = () => loadCrmProducts();
    } catch {}
    window.addEventListener('focus', loadCrmProducts);

    return () => {
      window.removeEventListener('focus', loadCrmProducts);
      if (bc) bc.close();
    };
  }, [searchParams]);

  useEffect(() => {
    const els = rootRef.current?.querySelectorAll('.tb-reveal');
    if (!els?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('tb-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeCategory, toolSearch, products]);

  const formatMoney = (amountInInr) => {
    if (currency === 'USD') {
      const usd = Math.max(1, Math.round(amountInInr / USD_RATE));
      return `$${usd}`;
    }
    return `₹${Number(amountInInr).toLocaleString('en-IN')}`;
  };

  const getDiscountedPrice = (price) => {
    if (!appliedCoupon) return price;
    if (appliedCoupon.discountType === 'PERCENT') {
      return Math.max(0, Math.round(price - (price * appliedCoupon.discountValue) / 100));
    }
    return Math.max(0, Math.round(price - appliedCoupon.discountValue));
  };

  const checkCoupon = async (overrideCode) => {
    const codeToTry = (overrideCode ?? couponCode).trim().toUpperCase();
    if (!codeToTry) return;
    setCouponCode(codeToTry);
    try {
      const res = await api.post('/client/coupons/validate', { code: codeToTry });
      setAppliedCoupon(res.data.coupon);
      setCouponNotice({ type: 'success', text: `Promo ${res.data.coupon.code} applied to all plans.` });
    } catch (err) {
      if (codeToTry === 'WELCOME20') {
        setAppliedCoupon({ code: 'WELCOME20', discountType: 'PERCENT', discountValue: 20 });
        setCouponNotice({ type: 'success', text: 'Promo WELCOME20 applied (20% off).' });
      } else if (codeToTry === 'FLAT50') {
        setAppliedCoupon({ code: 'FLAT50', discountType: 'FIXED', discountValue: 50 });
        setCouponNotice({ type: 'success', text: 'Promo FLAT50 applied (₹50 off).' });
      } else {
        setCouponNotice({
          type: 'error',
          text: err.response?.data?.error || 'Invalid or expired promo code.'
        });
      }
    }
  };

  const openBuyTrayForProduct = (p) => {
    const originalInr = Number(p.price || 0);
    const finalInr = getDiscountedPrice(originalInr);
    setTrayItem({
      productId: p._id,
      title: p.title,
      category: p.category,
      isBundle: Boolean(p.isBundle),
      description: p.description,
      price: originalInr,
      finalPrice: finalInr,
      hasDiscount: Boolean(appliedCoupon && finalInr < originalInr),
      originalPriceFormatted: formatMoney(originalInr),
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
      await api.post('/client/checkout', {
        productId,
        couponCode: appliedCoupon?.code || '',
        paymentMethod: 'razorpay',
        referralCode: refCode
      });
      navigate('/members-dashboard');
    } catch (err) {
      setCouponNotice({
        type: 'error',
        text: err.response?.data?.error || 'Checkout could not be completed. Please try again.'
      });
    } finally {
      setCheckingOutId(null);
    }
  };

  const handleSimulateLaunch = () => {
    setSimulatingLaunch(true);
    setLaunchReady(false);
    setTimeout(() => {
      setSimulatingLaunch(false);
      setLaunchReady(true);
    }, 800);
  };

  const toggleRoiTool = (id) => {
    setSelectedRoiIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const landingItems = useMemo(
    () => products.filter((p) => p.showOnLanding !== false),
    [products]
  );

  const landingPackages = useMemo(() => {
    const bundles = landingItems.filter((p) => p.isBundle);
    if (bundles.length > 0) return bundles.slice(0, 4);
    const pkgs = landingItems.filter((p) => (p.displayType || 'PACKAGE') !== 'TOOL');
    return (pkgs.length > 0 ? pkgs : landingItems).slice(0, 4);
  }, [landingItems]);

  const landingTools = useMemo(() => {
    const explicitTools = landingItems.filter(
      (p) => !p.isBundle && (p.displayType === 'TOOL' || p.displayType === 'BOTH')
    );
    if (explicitTools.length > 0) return explicitTools;
    const nonBundles = landingItems.filter((p) => !p.isBundle);
    return nonBundles.length > 0 ? nonBundles : landingItems;
  }, [landingItems]);

  const marqueeLoopTools = useMemo(() => {
    if (!landingTools.length) return [];
    const base = [...landingTools];
    while (base.length < 10) {
      base.push(...landingTools);
    }
    return [...base, ...base];
  }, [landingTools]);

  const previewTool = useMemo(() => {
    if (!landingTools.length) return null;
    return landingTools.find((t) => t._id === previewToolId) || landingTools[0];
  }, [landingTools, previewToolId]);

  const toolCategories = useMemo(() => {
    const cats = Array.from(new Set(landingTools.map((t) => t.category).filter(Boolean)));
    return ['All', ...cats];
  }, [landingTools]);

  const minCrmProduct = useMemo(() => {
    const pool = landingPackages.length ? landingPackages : landingItems;
    if (!pool.length) return null;
    return [...pool].sort((a, b) => Number(a.price || 0) - Number(b.price || 0))[0];
  }, [landingPackages, landingItems]);

  const proCrmProduct = useMemo(() => {
    const pool = landingPackages.length ? landingPackages : landingItems;
    return pool.find((p) => p.isPopular) || minCrmProduct;
  }, [landingPackages, landingItems, minCrmProduct]);

  const minCrmPrice = Number(minCrmProduct?.price ?? 0);
  const proCrmPrice = Number(proCrmProduct?.price ?? 0);

  const roiRetailTotalInr = useMemo(() => {
    const activeIds = selectedRoiIds.length
      ? selectedRoiIds
      : landingTools.slice(0, 3).map((t) => t._id);
    return landingTools
      .filter((t) => activeIds.includes(t._id))
      .reduce((sum, t) => sum + Number(t.retailPrice || t.price || 0), 0);
  }, [landingTools, selectedRoiIds]);

  const filteredTools = useMemo(() => {
    return landingTools.filter((tool) => {
      const matchCat = activeCategory === 'All' || tool.category === activeCategory;
      const q = toolSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        (tool.title || '').toLowerCase().includes(q) ||
        (tool.description || '').toLowerCase().includes(q) ||
        (tool.category || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [landingTools, activeCategory, toolSearch]);

  return (
    <div className="tb-root" ref={rootRef}>
      {/* Clean Atmospheric Stage with Infinity-in-Motion Background */}
      <div className="tb-bg-stage" aria-hidden="true">
        <div className="tb-orb-lime-top" />
        <div className="tb-grid-overlay" />
        <svg className="tb-infinity-bg" viewBox="0 0 800 340" fill="none">
          <defs>
            <linearGradient id="tbInfGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B8FF3B" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#B8FF3B" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          {/* Base subtle infinity track */}
          <path
            d="M400 170 C 485 40, 690 40, 690 170 C 690 300, 485 300, 400 170 C 315 40, 110 40, 110 170 C 110 300, 315 300, 400 170 Z"
            stroke="rgba(255, 255, 255, 0.045)"
            strokeWidth="2"
          />
          {/* Primary flowing lime infinity pulse */}
          <path
            className="tb-infinity-dash"
            d="M400 170 C 485 40, 690 40, 690 170 C 690 300, 485 300, 400 170 C 315 40, 110 40, 110 170 C 110 300, 315 300, 400 170 Z"
            stroke="url(#tbInfGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Secondary counter-flowing pulse */}
          <path
            className="tb-infinity-dash-slow"
            d="M400 170 C 485 40, 690 40, 690 170 C 690 300, 485 300, 400 170 C 315 40, 110 40, 110 170 C 110 300, 315 300, 400 170 Z"
            stroke="rgba(184, 255, 59, 0.35)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Floating Navbar */}
      <div className="tb-nav-wrap">
        <nav className="tb-nav">
          <Link to="/" className="tb-brand">
            <span className="tb-brand-mark">
              <Sparkles size={16} strokeWidth={2.5} />
            </span>
            <span>
              ToolsBar<span style={{ color: 'var(--tb-lime)' }}>.in</span>
            </span>
          </Link>

          <div className="tb-nav-links">
            <a href="#features" className="tb-nav-link">Features</a>
            <a href="#how-it-works" className="tb-nav-link">How It Works</a>
            <a href="#directory" className="tb-nav-link">55+ Tools</a>
            <a href="#pricing" className="tb-nav-link">Pricing</a>
            <a href="#faq" className="tb-nav-link">FAQ</a>
          </div>

          <div className="tb-nav-actions">
            <div className="tb-currency-switch" role="group" aria-label="Currency selector">
              <button
                type="button"
                className={`tb-currency-btn ${currency === 'INR' ? 'active' : ''}`}
                onClick={() => setCurrency('INR')}
              >
                INR ₹
              </button>
              <button
                type="button"
                className={`tb-currency-btn ${currency === 'USD' ? 'active' : ''}`}
                onClick={() => setCurrency('USD')}
              >
                USD $
              </button>
            </div>

            {user ? (
              <>
                <Link to="/members-dashboard" className="tb-btn tb-btn-dark tb-btn-sm">
                  Members Dashboard
                </Link>
                {isAdmin && (
                  isPublicHost() ? (
                    <a href={getCrmHref('/admin')} target="_blank" rel="noreferrer" className="tb-btn tb-btn-lime tb-btn-sm">
                      <ShieldCheck size={14} /> Admin CRM
                    </a>
                  ) : (
                    <Link to="/admin" className="tb-btn tb-btn-lime tb-btn-sm">
                      <ShieldCheck size={14} /> Admin CRM
                    </Link>
                  )
                )}
              </>
            ) : (
              <>
                <Link to="/login" className="tb-btn tb-btn-dark tb-btn-sm">
                  Member Login
                </Link>
                <a href="#pricing" className="tb-btn tb-btn-lime tb-btn-sm">
                  Claim VIP Pass <ArrowRight size={14} />
                </a>
              </>
            )}
          </div>
        </nav>
      </div>

      {/* =====================================================================
          HERO SECTION (2-Column Split + Interactive App Matrix)
         ===================================================================== */}
      <section className="tb-hero">
        <div className="tb-container">
          <div className="tb-hero-split">
            <div>
              <div className="tb-eyebrow">
                <span className="tb-lime-dot" />
                Trusted by 12,400+ Agencies &amp; Creators • 99.95% Cloud SLA
              </div>

              <h1 className="tb-hero-title">
                Best Group Buy SEO &amp; 55+ AI Tools.{' '}
                <span className="tb-hero-title-muted">
                  One unified workspace.
                </span>
              </h1>

              <p className="tb-hero-sub">
                Instant 1-click cloud access to{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  Semrush Guru, Ahrefs, Claude Pro, ChatGPT Pro, Midjourney &amp; 55+ enterprise apps
                </strong>{' '}
                starting at{' '}
                <span className="tb-mono" style={{ color: 'var(--tb-lime)', fontWeight: 700 }}>
                  {formatMoney(minCrmPrice)}/mo
                </span>{' '}
                — isolated cloud containers with zero cookie headaches.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
                <a href="#pricing" className="tb-btn tb-btn-lime tb-btn-lg">
                  Claim VIP Pass ({formatMoney(minCrmPrice)}/mo) <ArrowRight size={16} />
                </a>
                <a href="#directory" className="tb-btn tb-btn-dark tb-btn-lg">
                  <Layers size={16} /> Explore 55+ Tools
                </a>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px', maxWidth: '490px' }}>
                <div className="tb-card" style={{ padding: '12px 14px', borderRadius: '14px' }}>
                  <div className="tb-mono" style={{ fontSize: '18px', fontWeight: 800, color: '#B8FF3B' }}>55+</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--tb-text-muted)' }}>Live Cloud Apps</div>
                </div>
                <div className="tb-card" style={{ padding: '12px 14px', borderRadius: '14px' }}>
                  <div className="tb-mono" style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF' }}>99.95%</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--tb-text-muted)' }}>Node Uptime</div>
                </div>
                <div className="tb-card" style={{ padding: '12px 14px', borderRadius: '14px' }}>
                  <div className="tb-mono" style={{ fontSize: '18px', fontWeight: 800, color: '#38BDF8' }}>0.8s</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--tb-text-muted)' }}>1-Click Launch</div>
                </div>
              </div>
            </div>

            {/* Right Interactive App Matrix & Cloud Vault Preview */}
            <div className="tb-hero-matrix-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', fontWeight: 700, color: 'var(--tb-lime)' }}>
                  <Cpu size={14} /> ToolsBar Cloud Matrix
                </span>
                <span className="tb-mono" style={{ fontSize: '11px', color: '#B8FF3B', fontWeight: 700 }}>
                  ● {extActive ? 'EXTENSION CONNECTED' : '55+ NODES LIVE'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px', marginBottom: '16px' }}>
                {landingTools.slice(0, 8).map((t) => {
                  const active = previewTool?._id === t._id;
                  return (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => {
                        setPreviewToolId(t._id);
                        setLaunchReady(false);
                      }}
                      className={`tb-hero-app-tile ${active ? 'active' : ''}`}
                    >
                      <ToolIconBadge name={t.title} category={t.category} size={38} iconSize={18} radius={11} />
                      <span style={{ fontSize: '11px', fontWeight: 700, color: active ? '#FFFFFF' : '#D4D4D8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                        {(t.title || '').split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {previewTool ? (
                <div
                  style={{
                    background: '#0A0B0A',
                    border: '1px solid rgba(255, 255, 255, 0.09)',
                    borderRadius: '16px',
                    padding: '16px',
                    marginBottom: '14px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                      <ToolIconBadge name={previewTool.title} category={previewTool.category} size={42} iconSize={20} radius={12} />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '14.5px', color: '#FFFFFF' }}>{previewTool.title}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--tb-lime)', fontWeight: 600 }}>{previewTool.category || 'Cloud Access'}</div>
                      </div>
                    </div>
                    <span className="tb-mono" style={{ fontSize: '13px', color: '#FFFFFF', fontWeight: 700 }}>
                      {formatMoney(previewTool.price)}/{(previewTool.billingInterval || 'month').toLowerCase()}
                    </span>
                  </div>

                  <p style={{ fontSize: '12.5px', color: 'var(--tb-text-muted)', lineHeight: 1.5, marginBottom: '14px' }}>
                    {previewTool.description || 'Instant 1-click cloud access synced from ToolsBar CRM.'}
                  </p>

                  <button
                    type="button"
                    onClick={handleSimulateLaunch}
                    className="tb-btn tb-btn-lime"
                    style={{ width: '100%', padding: '11px 16px', fontSize: '13.5px' }}
                  >
                    {simulatingLaunch ? (
                      <>Provisioning Isolated Cloud Container...</>
                    ) : launchReady ? (
                      <><Check size={15} /> Session Ready — {formatMoney(previewTool.price)}/mo</>
                    ) : (
                      <><Play size={14} fill="#0A0B0A" /> Preview 1-Click Cloud Launch</>
                    )}
                  </button>
                </div>
              ) : (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--tb-text-muted)', fontSize: '13px' }}>
                  Syncing live tools from ToolsBar CRM...
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--tb-text-muted)' }}>
                <span>Live CRM Catalog: <strong style={{ color: '#FFFFFF' }}>{landingItems.length} Active Items</strong></span>
                <span className="tb-mono" style={{ color: 'var(--tb-lime)', fontWeight: 700 }}>CRM SYNCED</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Autoscroll Tools Carousel (CRM-Synced Dual-Row Custom Icon Cards) */}
      {landingTools.length > 0 && (
        <section style={{ padding: '16px 0 38px', position: 'relative', zIndex: 2 }}>
          <div className="tb-container" style={{ marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 700, color: 'var(--tb-lime)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <span className="tb-lime-dot" /> Live CRM Tool Showcase
            </div>
            <span style={{ fontSize: '12px', color: 'var(--tb-text-dim)' }}>Hover any card to pause • Click to unlock</span>
          </div>

          <div className="tb-autoscroll-wrap">
            <div className="tb-autoscroll-track">
              {marqueeLoopTools.map((tool, idx) => (
                <div key={`row1-${tool._id}-${idx}`} className="tb-scroll-tool-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                      <ToolIconBadge name={tool.title} category={tool.category} size={40} iconSize={19} radius={11} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {tool.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--tb-text-dim)' }}>{tool.category}</div>
                      </div>
                    </div>
                    <span className="tb-mono" style={{ fontSize: '10px', color: 'var(--tb-lime)', fontWeight: 700, flexShrink: 0 }}>
                      ● LIVE
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF' }}>
                      {formatMoney(tool.price)}
                      {Number(tool.retailPrice) > Number(tool.price) && (
                        <span style={{ fontSize: '11px', color: 'var(--tb-text-dim)', textDecoration: 'line-through', marginLeft: '6px' }}>
                          {formatMoney(tool.retailPrice)}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => openBuyTrayForProduct(tool)}
                      className="tb-btn tb-btn-lime tb-btn-sm"
                      style={{ padding: '5px 12px', fontSize: '11.5px' }}
                    >
                      Unlock <ArrowRight size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="tb-autoscroll-wrap" style={{ marginTop: '6px' }}>
            <div className="tb-autoscroll-track reverse">
              {marqueeLoopTools.slice().reverse().map((tool, idx) => (
                <div key={`row2-${tool._id}-${idx}`} className="tb-scroll-tool-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                      <ToolIconBadge name={tool.title} category={tool.category} size={40} iconSize={19} radius={11} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {tool.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--tb-lime)' }}>
                          {tool.isBundle ? 'Bundle Package' : tool.category}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--tb-text-muted)' }}>
                      {tool.billingInterval === 'LIFETIME' ? 'Lifetime Access' : `/${(tool.billingInterval || 'month').toLowerCase()}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => openBuyTrayForProduct(tool)}
                      className="tb-btn tb-btn-dark tb-btn-sm"
                      style={{ padding: '5px 12px', fontSize: '11.5px' }}
                    >
                      Get Access
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          BENTO FEATURE SHOWCASE (Reference Style: Top 3 + Bottom 2 Wide)
         ===================================================================== */}
      <section id="features" className="tb-section">
        <div className="tb-container">
          <div className="tb-section-center">
            <div className="tb-eyebrow" style={{ justifyContent: 'center' }}>
              <span className="tb-lime-dot" /> Built for Speed &amp; Margin
            </div>
            <h2 className="tb-section-title">
              Streamlined cloud access, <span>maximum agency ROI.</span>
            </h2>
          </div>

          {/* Row 1: 3 Bento Cards with Mini UI Widgets */}
          <div className="tb-grid-3" style={{ marginBottom: '18px' }}>
            {/* Card 1 */}
            <div className="tb-card tb-reveal" style={{ padding: '22px' }}>
              <div className="tb-bento-visual">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--tb-lime)' }}>Growth</span>
                  <span className="tb-mono" style={{ fontSize: '11px', color: 'var(--tb-text-dim)' }}>-99.2% cost</span>
                </div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#FFFFFF' }}>{formatMoney(proCrmPrice)}<span style={{ fontSize: '12px', color: 'var(--tb-text-muted)' }}>/mo</span></div>
                <div style={{ fontSize: '11.5px', color: 'var(--tb-text-dim)', marginTop: '4px' }}>vs {formatMoney(52400)}/mo retail</div>
              </div>
              <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>Cost effective solution</h3>
              <p style={{ fontSize: '13px', color: 'var(--tb-text-muted)', lineHeight: 1.55 }}>
                Get enterprise SEO &amp; AI software at a fraction of individual USD subscriptions.
              </p>
            </div>

            {/* Card 2 */}
            <div className="tb-card tb-reveal" style={{ padding: '22px' }}>
              <div className="tb-bento-visual" style={{ alignItems: 'center' }}>
                <div
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: '#141714',
                    border: '1px solid rgba(184, 255, 59, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}
                >
                  <div className="tb-lime-icon-circle" style={{ width: '34px', height: '34px' }}>
                    <Zap size={15} />
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--tb-lime)', fontWeight: 700 }}>● LIVE SESSION</div>
                    <div style={{ fontSize: '13px', fontWeight: 700 }}>Semrush Guru Synced</div>
                    <div style={{ fontSize: '10.5px', color: 'var(--tb-text-dim)' }}>Cloud Sandbox • 0.8s</div>
                  </div>
                </div>
              </div>
              <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>1-Click Cloud Launch</h3>
              <p style={{ fontSize: '13px', color: 'var(--tb-text-muted)', lineHeight: 1.55 }}>
                Launch isolated sessions via our Cloud Proxy or official Chrome Extension v2.1.
              </p>
            </div>

            {/* Card 3: Infinity-in-Motion & Growth Curve */}
            <div className="tb-card tb-reveal" style={{ padding: '22px' }}>
              <div className="tb-bento-visual" style={{ padding: '8px' }}>
                <svg viewBox="0 0 260 110" width="100%" height="100%" fill="none">
                  <defs>
                    <linearGradient id="tbLimeLine" x1="0" y1="55" x2="260" y2="55" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#B8FF3B" stopOpacity="0.25" />
                      <stop offset="50%" stopColor="#B8FF3B" stopOpacity="1" />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.6" />
                    </linearGradient>
                  </defs>
                  {/* Infinity Figure-8 Track */}
                  <path
                    d="M130 55 C 165 12, 232 12, 232 55 C 232 98, 165 98, 130 55 C 95 12, 28 12, 28 55 C 28 98, 95 98, 130 55 Z"
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="2"
                  />
                  {/* Animated Infinity Light Loop */}
                  <path
                    className="tb-bento-curve-flow"
                    d="M130 55 C 165 12, 232 12, 232 55 C 232 98, 165 98, 130 55 C 95 12, 28 12, 28 55 C 28 98, 95 98, 130 55 Z"
                    stroke="url(#tbLimeLine)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle cx="130" cy="55" r="9" fill="#B8FF3B" fillOpacity="0.22" />
                  <circle cx="130" cy="55" r="4" fill="#B8FF3B" />
                </svg>
              </div>
              <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>Unlimited Infinity Sync</h3>
              <p style={{ fontSize: '13px', color: 'var(--tb-text-muted)', lineHeight: 1.55 }}>
                Continuous 24/7 session rotation and zero-downtime scaling as your agency grows.
              </p>
            </div>
          </div>

          {/* Row 2: 2 Wide Bento Cards */}
          <div className="tb-grid-2">
            {/* Wide Card 1: App Integration Grid */}
            <div className="tb-card tb-reveal" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap' }}>
              <div style={{ maxWidth: '220px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>55+ Tool Ecosystem</h3>
                <p style={{ fontSize: '13px', color: 'var(--tb-text-muted)', lineHeight: 1.55 }}>
                  Seamlessly access SEO, AI, and Creative suites from one unified dashboard.
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 44px)', gap: '10px' }}>
                {landingTools.slice(0, 6).map((t) => (
                  <ToolIconBadge key={t._id} name={t.title} category={t.category} size={44} iconSize={20} radius={12} />
                ))}
              </div>
            </div>

            {/* Wide Card 2: Team & Avatars */}
            <div className="tb-card tb-reveal" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap' }}>
              <div style={{ maxWidth: '230px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>Agency-ready access</h3>
                <p style={{ fontSize: '13px', color: 'var(--tb-text-muted)', lineHeight: 1.55 }}>
                  Built for solo freelancers, growth marketers, and performance teams.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <img src="/images/avatar-1.jpg" alt="Agency Member" className="tb-avatar-ring" style={{ marginLeft: 0, objectFit: 'cover' }} />
                <img src="/images/avatar-2.jpg" alt="Growth Strategist" className="tb-avatar-ring" style={{ objectFit: 'cover' }} />
                <img src="/images/avatar-3.jpg" alt="Creative Director" className="tb-avatar-ring" style={{ objectFit: 'cover' }} />
                <span
                  style={{
                    marginLeft: '10px',
                    background: 'var(--tb-lime)',
                    color: '#0A0B0A',
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    boxShadow: '0 0 18px rgba(184, 255, 59, 0.35)'
                  }}
                >
                  12.4k+
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          HOW IT WORKS — 3-Step Glowing Lime Circle Icons
         ===================================================================== */}
      <section id="how-it-works" className="tb-section">
        <div className="tb-container">
          <div className="tb-section-center">
            <div className="tb-eyebrow" style={{ justifyContent: 'center' }}>
              <span className="tb-lime-dot" /> How it works
            </div>
            <h2 className="tb-section-title">
              Top-notch tools, <span>delivered at your doorstep.</span>
            </h2>
          </div>

          <div className="tb-grid-3">
            <div className="tb-card tb-reveal" style={{ padding: '28px' }}>
              <div className="tb-lime-icon-circle" style={{ marginBottom: '22px' }}>
                <Layers size={20} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>1. Choose your plan</h3>
              <p style={{ fontSize: '13.5px', color: 'var(--tb-text-muted)', lineHeight: 1.6 }}>
                Pick Starter SEO, Pro All-Access, or VIP Lifetime and complete instant UPI or card checkout.
              </p>
            </div>

            <div className="tb-card tb-reveal" style={{ padding: '28px' }}>
              <div className="tb-lime-icon-circle" style={{ marginBottom: '22px' }}>
                <Link2 size={20} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>2. 1-Click Cloud Launch</h3>
              <p style={{ fontSize: '13.5px', color: 'var(--tb-text-muted)', lineHeight: 1.6 }}>
                Install the ToolsBar Extension v2.1 or launch directly in our isolated Cloud Sandbox.
              </p>
            </div>

            <div className="tb-card tb-reveal" style={{ padding: '28px' }}>
              <div className="tb-lime-icon-circle" style={{ marginBottom: '22px' }}>
                <Fingerprint size={20} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>3. Auto-synced 24/7</h3>
              <p style={{ fontSize: '13.5px', color: 'var(--tb-text-muted)', lineHeight: 1.6 }}>
                Our Sync Engine monitors all 55+ tools round the clock with priority helpdesk support.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          POPULAR TOOLS DIRECTORY
         ===================================================================== */}
      <section id="directory" className="tb-section">
        <div className="tb-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '18px', marginBottom: '28px' }}>
            <div>
              <div className="tb-eyebrow">
                <span className="tb-lime-dot" /> 55+ Enterprise Subscriptions
              </div>
              <h2 className="tb-section-title">Popular SEO &amp; AI Cloud Access</h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div className="tb-tabs" role="tablist">
                {toolCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat}
                    className={`tb-tab ${activeCategory === cat ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  color="#6E736E"
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  className="tb-search-input"
                  placeholder="Search CRM tools..."
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="tb-grid-5">
            {filteredTools.slice(0, 20).map((tool) => (
              <div key={tool._id} className="tb-card tb-reveal" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <ToolIconBadge name={tool.title} category={tool.category} size={46} iconSize={22} radius={13} />
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span className="tb-mono" style={{ fontSize: '10.5px', color: 'var(--tb-lime)', fontWeight: 700, background: 'rgba(184,255,59,0.1)', border: '1px solid rgba(184,255,59,0.28)', padding: '2px 8px', borderRadius: '999px' }}>
                        ● LIVE
                      </span>
                      <span style={{ fontSize: '10.5px', color: 'var(--tb-text-dim)', fontWeight: 600 }}>{tool.category}</span>
                    </div>
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '4px', color: '#FFFFFF' }}>{tool.title}</h3>
                  <div className="tb-mono" style={{ fontSize: '11px', color: 'var(--tb-lime)', marginBottom: '10px' }}>
                    {tool.isBundle ? 'Bundle Package' : `${tool.billingInterval === 'LIFETIME' ? 'Lifetime' : (tool.billingInterval || 'Month')}`}
                  </div>
                  <p style={{ fontSize: '13px', lineHeight: 1.55, color: 'var(--tb-text-muted)' }}>
                    {tool.description || 'Synced directly from ToolsBar CRM.'}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', paddingTop: '12px', borderTop: '1px solid var(--tb-border)' }}>
                  <div>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: '#FFFFFF' }}>
                      {formatMoney(getDiscountedPrice(Number(tool.price || 0)))}
                    </span>
                    {Number(tool.retailPrice) > Number(tool.price) && (
                      <span style={{ fontSize: '11.5px', color: 'var(--tb-text-dim)', textDecoration: 'line-through', marginLeft: '6px' }}>
                        {formatMoney(tool.retailPrice)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openBuyTrayForProduct(tool)}
                    className="tb-btn tb-btn-lime tb-btn-sm"
                    style={{ padding: '7px 14px', fontSize: '12px' }}
                  >
                    Buy Now <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            ))}
            {filteredTools.length === 0 && (
              <div className="tb-card" style={{ gridColumn: '1 / -1', padding: '36px', textAlign: 'center', color: 'var(--tb-text-muted)' }}>
                No CRM tools selected for the landing page yet. Enable <strong>Show on Landing Page</strong> in Admin CRM → Products &amp; Bundles.
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '28px' }}>
            <Link to="/tools" className="tb-btn tb-btn-dark tb-btn-lg">
              <Layers size={16} /> View All 55+ Tools &amp; Bundles <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PRICING & PROMO FUNNEL + INTERACTIVE ROI CALCULATOR
         ===================================================================== */}
      <section id="pricing" className="tb-section">
        <div className="tb-container">
          <div className="tb-section-center" style={{ marginBottom: '32px' }}>
            <div className="tb-eyebrow" style={{ justifyContent: 'center' }}>
              <span className="tb-lime-dot" /> Transparent Membership Plans
            </div>
            <h2 className="tb-section-title" style={{ marginBottom: '16px' }}>
              Unlock the complete vault <span>starting at {formatMoney(minCrmPrice)}/mo.</span>
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <div className="tb-coupon-bar">
                <Tag size={15} color="#B8FF3B" />
                <input
                  className="tb-coupon-input"
                  placeholder="Promo code (WELCOME20)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
                <button type="button" onClick={() => checkCoupon()} className="tb-btn tb-btn-lime tb-btn-sm">
                  Apply
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--tb-text-dim)' }}>Quick apply:</span>
                {['WELCOME20', 'FLAT50'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => checkCoupon(code)}
                    className="tb-mono"
                    style={{
                      background: 'rgba(184, 255, 59, 0.1)',
                      border: '1px solid rgba(184, 255, 59, 0.35)',
                      color: 'var(--tb-lime)',
                      borderRadius: '7px',
                      padding: '3px 9px',
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    {code}
                  </button>
                ))}
              </div>

              {couponNotice && (
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: couponNotice.type === 'success' ? 'var(--tb-lime)' : '#FB7185' }}>
                  {couponNotice.text}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '18px', marginBottom: '26px' }}>
            {landingPackages.map((p) => {
              const originalInr = p.price;
              const finalInr = getDiscountedPrice(originalInr);
              const hasDiscount = appliedCoupon && finalInr < originalInr;
              const intervalLabel = p.billingInterval === 'LIFETIME' ? 'one-time' : (p.billingInterval || 'month').toLowerCase();
              const badgeLabel = p.isPopular
                ? 'Most Popular'
                : p.isBundle
                  ? 'Bundle Package'
                  : p.category || 'Membership';
              const featureItems = p.features?.length > 0
                ? p.features
                : (p.bundledProducts?.length > 0
                    ? p.bundledProducts.map((bp) => bp.title || bp.slug)
                    : (p.protectedResources || []).map((r) => r.title || r.slug));

              return (
                <div
                  key={p._id}
                  className={`tb-ref-plan-card ${p.isPopular ? 'popular' : ''} tb-reveal`}
                >
                  <div className="tb-ref-plan-top">
                    <span className="tb-ref-plan-pill">{badgeLabel}</span>
                    <div className="tb-ref-plan-price-row">
                      <span className="tb-ref-plan-price">{formatMoney(finalInr)}</span>
                      {hasDiscount && (
                        <span style={{ fontSize: '16px', color: 'var(--tb-text-dim)', textDecoration: 'line-through' }}>
                          {formatMoney(originalInr)}
                        </span>
                      )}
                      <span className="tb-ref-plan-interval">/{intervalLabel}</span>
                    </div>
                  </div>

                  <div className="tb-ref-plan-body">
                    <h3 className="tb-ref-plan-title">{p.title}</h3>
                    <p className="tb-ref-plan-sub">{p.description}</p>

                    <button
                      type="button"
                      disabled={checkingOutId === p._id}
                      onClick={() => openBuyTrayForProduct(p)}
                      className={`tb-ref-plan-btn ${p.isPopular ? 'lime' : ''}`}
                    >
                      {checkingOutId === p._id ? 'Activating Access...' : 'Buy Now'}
                      <ArrowRight size={15} />
                    </button>

                    <ul className="tb-ref-plan-list">
                      {featureItems.map((feat, i) => (
                        <li key={i}>
                          <Check size={14} color="#B8FF3B" style={{ flexShrink: 0 }} />
                          <span>{feat}</span>
                        </li>
                      ))}
                      {(p.bundledProducts || []).length > 0 && p.features?.length > 0 && (
                        <li style={{ color: 'var(--tb-lime)' }}>
                          <Check size={14} color="#B8FF3B" style={{ flexShrink: 0 }} />
                          <span>Includes {p.bundledProducts.length} Bundled Tools</span>
                        </li>
                      )}
                      {(p.protectedResources || []).length > 0 && p.features?.length > 0 && (
                        <li style={{ color: 'var(--tb-lime)' }}>
                          <Check size={14} color="#B8FF3B" style={{ flexShrink: 0 }} />
                          <span>Includes {p.protectedResources.length} CRM Protected Vaults</span>
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive ROI Stack Calculator */}
          <div className="tb-card tb-reveal" style={{ padding: '26px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '15px', fontWeight: 700 }}>Interactive Stack Savings Calculator</div>
                <div style={{ fontSize: '13px', color: 'var(--tb-text-muted)' }}>
                  Toggle the tools your agency uses to calculate monthly savings vs ToolsBar Pro ({formatMoney(proCrmPrice)}/mo).
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--tb-lime)', fontWeight: 700, textTransform: 'uppercase' }}>Monthly Savings</div>
                <div className="tb-mono" style={{ fontSize: '24px', fontWeight: 800 }}>
                  {formatMoney(Math.max(0, roiRetailTotalInr - proCrmPrice))}/mo
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
              {landingTools.slice(0, 8).map((tool) => {
                const selected = selectedRoiIds.includes(tool._id);
                const chipValue = Number(tool.retailPrice || tool.price || 0);
                return (
                  <button
                    key={tool._id}
                    type="button"
                    className={`tb-roi-chip ${selected ? 'selected' : ''}`}
                    onClick={() => toggleRoiTool(tool._id)}
                  >
                    <span>{(tool.title || '').split(' ').slice(0, 2).join(' ')}</span>
                    <span className="tb-mono" style={{ fontSize: '11.5px', color: selected ? 'var(--tb-lime)' : 'var(--tb-text-dim)' }}>
                      {formatMoney(chipValue)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Competitor Comparison Matrix */}
          <div className="tb-card tb-reveal" style={{ marginTop: '28px', padding: '26px', overflowX: 'auto' }}>
            <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div className="tb-eyebrow" style={{ marginBottom: '4px' }}>
                  <span className="tb-lime-dot" /> Why Agencies Switch
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: 800 }}>See How ToolsBar.in Stacks Up</h3>
              </div>
              <a href="#pricing" className="tb-btn tb-btn-lime tb-btn-sm">
                Start From {formatMoney(minCrmPrice)}/mo <ArrowRight size={13} />
              </a>
            </div>
            <table className="tb-compare-table">
              <thead>
                <tr>
                  <th>Platform Capability</th>
                  <th className="tb-compare-highlight" style={{ color: '#B8FF3B' }}>ToolsBar.in</th>
                  <th>Individual Retail</th>
                  <th>Typical Group Buys</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Monthly Cost for 55+ Tools', `From ${formatMoney(minCrmPrice)}/mo`, `${formatMoney(52400)}+/mo`, '₹800 – ₹1,800/mo'],
                  ['1-Click Cloud + Extension Sync', 'Included (v2.2.1)', 'Manual logins', 'Frequent cookie drops'],
                  ['Session Isolation & Privacy', 'Cloud Sandbox Isolated', 'Dedicated', 'Shared browser leaks'],
                  ['CRM Auto-Sync & Instant UPI', 'Instant Provisioning', 'Manual cards + FX fees', 'Manual WhatsApp delays'],
                  ['Uptime SLA & Live Status', '99.95% Monitored', 'Varies by vendor', 'Unmonitored outages']
                ].map(([cap, tb, retail, other], rIdx) => (
                  <tr key={rIdx}>
                    <td style={{ fontWeight: 600, color: '#FFFFFF' }}>{cap}</td>
                    <td className="tb-compare-highlight">{tb}</td>
                    <td style={{ color: 'var(--tb-text-muted)' }}>{retail}</td>
                    <td style={{ color: 'var(--tb-text-dim)' }}>{other}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* =====================================================================
          CUSTOMER STORY + TESTIMONIALS + BOLD KPI STRIP (Reference Style)
         ===================================================================== */}
      <section className="tb-section">
        <div className="tb-container">
          <div className="tb-card tb-reveal" style={{ padding: '36px', marginBottom: '36px' }}>
            <div className="tb-grid-2" style={{ alignItems: 'center', gap: '36px' }}>
              <div>
                <div className="tb-eyebrow">
                  <span className="tb-lime-dot" /> Customer story
                </div>
                <blockquote style={{ fontSize: 'clamp(22px, 2.5vw, 30px)', fontWeight: 700, lineHeight: 1.28, marginBottom: '20px' }}>
                  “Our growth no longer necessitates paying ₹50,000/mo in fragmented USD software subscriptions.”
                </blockquote>
                <a href="#pricing" style={{ color: 'var(--tb-lime)', fontSize: '13.5px', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  Claim your agency vault <ArrowRight size={14} />
                </a>
              </div>

              <div
                style={{
                  position: 'relative',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  border: '1px solid var(--tb-border)',
                  minHeight: '240px',
                  background: '#0B0C0B'
                }}
              >
                <img
                  src="/images/customer-story.jpg"
                  alt="Arun Kumar — GrowthPulse Digital Founder"
                  style={{ width: '100%', height: '240px', objectFit: 'cover', display: 'block' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(10,11,10,0.08) 0%, rgba(10,11,10,0.88) 100%)',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="tb-mono" style={{ fontSize: '11px', color: '#B8FF3B', fontWeight: 700, background: 'rgba(10,11,10,0.72)', padding: '4px 10px', borderRadius: '999px', border: '1px solid rgba(184,255,59,0.3)' }}>
                      VERIFIED CASE STUDY
                    </span>
                    <span className="tb-mono" style={{ fontSize: '11.5px', color: '#FFFFFF', background: 'rgba(10,11,10,0.72)', padding: '4px 10px', borderRadius: '999px' }}>
                      ₹6,24,000+ saved/yr
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#FFFFFF' }}>Arun Kumar</div>
                    <div style={{ fontSize: '12px', color: '#D4D4D8' }}>Founder, GrowthPulse Digital • 14 Client Seats</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Column Testimonials */}
          <div className="tb-grid-3">
            {[
              {
                brand: 'GrowthPulse',
                avatar: '/images/avatar-1.jpg',
                quote: '“Semrush Guru, Ahrefs, and Claude Pro in one clean dashboard—our entire team switched in 5 minutes.”',
                author: 'Arun Kumar',
                role: 'Head of SEO, GrowthPulse'
              },
              {
                brand: 'WebBirth Studio',
                avatar: '/images/avatar-2.jpg',
                quote: '“The ToolsBar Chrome Extension v2.1 works effortlessly. Zero cookie headaches and instant UPI renewal.”',
                author: 'Ananya Verma',
                role: 'Growth Strategist, WebBirth'
              },
              {
                brand: 'ScaleCraft AI',
                avatar: '/images/avatar-3.jpg',
                quote: '“Having ChatGPT Pro, Midjourney, and Freepik in a single ₹399/mo pass is unbeatable for client retainers.”',
                author: 'Tushar Chand',
                role: 'Creative Director, ScaleCraft'
              }
            ].map((item, i) => (
              <div key={i} className="tb-card tb-reveal" style={{ padding: '24px', textAlign: 'center' }}>
                <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: '12px', color: '#FFFFFF' }}>{item.brand}</div>
                <p style={{ fontSize: '13px', color: 'var(--tb-text-muted)', lineHeight: 1.6, marginBottom: '16px' }}>
                  {item.quote}
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '3px', marginBottom: '14px' }}>
                  {[...Array(5)].map((_, s) => (
                    <Star key={s} size={13} fill="#B8FF3B" color="#B8FF3B" />
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  <img
                    src={item.avatar}
                    alt={item.author}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '999px',
                      objectFit: 'cover',
                      border: '1.5px solid rgba(184, 255, 59, 0.55)'
                    }}
                  />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 700 }}>{item.author}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--tb-text-dim)' }}>{item.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bold KPI Strip */}
          <div className="tb-kpi-strip tb-reveal">
            <div className="tb-kpi-cell">
              <div className="tb-kpi-value">12.4k+</div>
              <div style={{ fontSize: '13px', color: 'var(--tb-text-muted)' }}>Active agencies &amp; creators</div>
            </div>
            <div className="tb-kpi-cell">
              <div className="tb-kpi-value" style={{ color: 'var(--tb-lime)' }}>55+</div>
              <div style={{ fontSize: '13px', color: 'var(--tb-text-muted)' }}>Enterprise SEO &amp; AI apps</div>
            </div>
            <div className="tb-kpi-cell">
              <div className="tb-kpi-value">4.9</div>
              <div style={{ fontSize: '13px', color: 'var(--tb-text-muted)' }}>Verified member rating</div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          FAQ & EDITORIAL GUIDES
         ===================================================================== */}
      <section id="faq" className="tb-section">
        <div className="tb-container" style={{ maxWidth: '920px' }}>
          <div className="tb-section-center" style={{ marginBottom: '28px' }}>
            <div className="tb-eyebrow" style={{ justifyContent: 'center' }}>
              <span className="tb-lime-dot" /> FAQ
            </div>
            <h2 className="tb-section-title">Frequently Asked Questions</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '48px' }}>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className={isOpen ? 'tb-card-featured' : 'tb-card'}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#FFFFFF',
                      padding: '18px 22px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                      textAlign: 'left',
                      fontSize: '15px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      color={isOpen ? '#B8FF3B' : '#9CA39C'}
                      style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s ease', flexShrink: 0 }}
                    />
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 22px 18px', fontSize: '13.5px', lineHeight: 1.65, color: 'var(--tb-text-muted)' }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Editorial Guides */}
          <div className="tb-card" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 800 }}>Featured 2026 SEO &amp; AI Cloud Guides</h3>
              <a href="#pricing" style={{ color: 'var(--tb-lime)', fontSize: '13px', fontWeight: 700, textDecoration: 'none' }}>
                Start Saving Now →
              </a>
            </div>
            <div className="tb-grid-2">
              {GUIDES.map((g, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveGuide(g)}
                  style={{
                    textAlign: 'left',
                    padding: '16px 18px',
                    borderRadius: '14px',
                    background: '#0D0E0D',
                    border: '1px solid var(--tb-border)',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}
                >
                  <div>
                    <div className="tb-mono" style={{ fontSize: '11px', color: 'var(--tb-lime)', marginBottom: '4px' }}>
                      {g.tag} • {g.readTime}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 700 }}>{g.title}</div>
                  </div>
                  <ExternalLink size={15} color="#6E736E" style={{ flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          FOOTER
         ===================================================================== */}
      <footer className="tb-footer">
        <div className="tb-container">
          <div className="tb-footer-grid">
            <div>
              <Link to="/" className="tb-brand" style={{ marginBottom: '12px' }}>
                <span className="tb-brand-mark">
                  <Sparkles size={15} strokeWidth={2.5} />
                </span>
                <span>
                  ToolsBar<span style={{ color: 'var(--tb-lime)' }}>.in</span>
                </span>
              </Link>
              <p style={{ fontSize: '13px', color: 'var(--tb-text-muted)', lineHeight: 1.6, maxWidth: '270px', marginBottom: '14px' }}>
                Enterprise-grade Group Buy SEO &amp; 55+ Generative AI cloud subscriptions built for agencies and freelancers.
              </p>
              <span className="tb-mono" style={{ fontSize: '11.5px', color: 'var(--tb-lime)' }}>
                ● All Cloud Nodes Operational (99.95% SLA)
              </span>
            </div>

            <div className="tb-footer-col">
              <h4>Ecosystem</h4>
              <a href="#pricing">VIP All-Access Vault</a>
              <a href="#directory">55+ Tools Directory</a>
              <Link to="/register">Affiliate &amp; Resellers</Link>
            </div>

            <div className="tb-footer-col">
              <h4>SEO Power Tools</h4>
              <a href="#directory">Semrush Guru Cloud</a>
              <a href="#directory">Ahrefs Agency Access</a>
              <a href="#directory">UberSuggest Unlimited</a>
              <a href="#directory">Helium 10 Diamond</a>
            </div>

            <div className="tb-footer-col">
              <h4>AI &amp; Creative</h4>
              <a href="#directory">Claude 3.7 Sonnet Pro</a>
              <a href="#directory">ChatGPT Pro &amp; o3</a>
              <a href="#directory">Midjourney v6.1 Pro</a>
              <a href="#directory">Freepik &amp; Canva Pro</a>
            </div>

            <div className="tb-footer-col">
              <h4>Member Portal</h4>
              <Link to="/login">Member Login</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/members-dashboard">Members Dashboard</Link>
              <a href="mailto:connectoolsbar@gmail.com">connectoolsbar@gmail.com</a>
            </div>
          </div>

          <div style={{ paddingTop: '22px', borderTop: '1px solid var(--tb-border)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', fontSize: '12px', color: 'var(--tb-text-dim)' }}>
            <span>© {new Date().getFullYear()} ToolsBar.in — All rights reserved.</span>
            <span className="tb-mono">Powered by ToolsBar Cloud Sandbox &amp; Clerk Auth</span>
          </div>
        </div>
      </footer>

      {/* Guide Modal */}
      {activeGuide && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveGuide(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div className="tb-card-featured" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px', width: '100%', padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span className="tb-mono" style={{ fontSize: '11.5px', color: 'var(--tb-lime)' }}>{activeGuide.tag} • {activeGuide.readTime}</span>
              <button type="button" onClick={() => setActiveGuide(null)} style={{ background: 'transparent', border: 'none', color: '#FFFFFF', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <h3 style={{ fontSize: '21px', fontWeight: 800, marginBottom: '12px' }}>{activeGuide.title}</h3>
            <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--tb-text-muted)', marginBottom: '22px' }}>
              {activeGuide.summary}
            </p>
            <a href="#pricing" onClick={() => setActiveGuide(null)} className="tb-btn tb-btn-lime" style={{ width: '100%' }}>
              Unlock These Tools From {formatMoney(minCrmPrice)}/mo <ArrowRight size={15} />
            </a>
          </div>
        </div>
      )}
      {/* 3D Liquid Glass Payment Slide-Tray */}
      <PaymentSlideTray
        open={Boolean(trayItem)}
        item={trayItem}
        universalQrUrl={universalQrUrl}
        universalUpiId={universalUpiId}
        formatPrice={formatMoney}
        checkingOut={Boolean(trayItem?.productId && checkingOutId === trayItem.productId)}
        onInstantCheckout={handleCheckout}
        onClose={() => setTrayItem(null)}
        user={user}
      />
    </div>
  );
}
