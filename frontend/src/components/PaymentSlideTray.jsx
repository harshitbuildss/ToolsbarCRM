import React, { useEffect, useState } from 'react';
import '../styles/payment-tray.css';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Sparkles,
  X,
  Zap
} from 'lucide-react';

export default function PaymentSlideTray({
  open,
  item,
  universalQrUrl = '',
  universalUpiId = '',
  formatPrice,
  checkingOut = false,
  onInstantCheckout,
  onClose,
  user
}) {
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !item) return null;

  const qrImage = item.customQrCodeUrl || universalQrUrl;
  const displayPrice = formatPrice
    ? formatPrice(item.finalPrice ?? item.price ?? 0)
    : `${item.currency === 'USD' ? '$' : '₹'}${Number(item.finalPrice ?? item.price ?? 0).toLocaleString('en-IN')}`;

  const intervalLabel = item.billingInterval === 'LIFETIME'
    ? 'one-time'
    : (item.billingInterval || 'month').toLowerCase();

  const featuresList = item.features?.length > 0
    ? item.features
    : (item.bundledProducts?.length > 0
        ? item.bundledProducts.map((bp) => bp.title || bp.slug)
        : (item.protectedResources || []).map((r) => r.title || r.slug));

  const copyUpi = async () => {
    if (!universalUpiId) return;
    try {
      await navigator.clipboard.writeText(universalUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {}
  };

  return (
    <div
      className="tb-liquid-tray-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Buy ${item.title || item.name}`}
      onClick={onClose}
    >
      <aside className="tb-liquid-tray" onClick={(e) => e.stopPropagation()}>
        <div className="tb-liquid-tray-sheen" aria-hidden="true" />

        <div className="tb-liquid-tray-head">
          <div>
            <span className="tb-liquid-pill">
              <Sparkles size={11} />
              {item.isBundle ? 'BUNDLE PACKAGE' : item.category || 'CLOUD TOOL'}
            </span>
            <h3 className="tb-liquid-title">{item.title || item.name}</h3>
          </div>
          <button
            type="button"
            className="tb-liquid-close"
            onClick={onClose}
            aria-label="Close payment drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="tb-liquid-price-box">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
            <span className="tb-liquid-price">{displayPrice}</span>
            {item.hasDiscount && item.originalPriceFormatted && (
              <span style={{ fontSize: '14px', color: '#8E948E', textDecoration: 'line-through' }}>
                {item.originalPriceFormatted}
              </span>
            )}
            <span style={{ fontSize: '13px', color: '#A3ABA3', fontWeight: 600 }}>
              / {intervalLabel}
            </span>
          </div>
          {item.description && (
            <p style={{ fontSize: '12.5px', color: '#B5BCB5', marginTop: '6px', lineHeight: 1.5 }}>
              {item.description}
            </p>
          )}
        </div>

        {featuresList.length > 0 && (
          <div className="tb-liquid-section">
            <div className="tb-liquid-label">WHAT IS INCLUDED</div>
            <ul className="tb-liquid-features">
              {featuresList.slice(0, 6).map((feat, idx) => (
                <li key={idx}>
                  <CheckCircle2 size={14} color="#B8FF3B" style={{ flexShrink: 0 }} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="tb-liquid-section">
          <div className="tb-liquid-label">
            <QrCode size={13} color="#B8FF3B" /> SCAN &amp; PAY VIA UNIVERSAL QR
          </div>

          {qrImage ? (
            <div className="tb-liquid-qr-card">
              <div className="tb-liquid-qr-frame">
                <img src={qrImage} alt="Payment QR Code" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', marginBottom: '4px' }}>
                  Instant UPI / QR Scan
                </div>
                <div style={{ fontSize: '12px', color: '#A3ABA3', lineHeight: 1.45, marginBottom: '10px' }}>
                  Scan with GPay, PhonePe, Paytm, or any UPI app for {displayPrice}.
                </div>
                {universalUpiId && (
                  <button type="button" onClick={copyUpi} className="tb-liquid-upi-btn">
                    <span className="tb-mono" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {universalUpiId}
                    </span>
                    {copiedUpi ? <Check size={13} color="#B8FF3B" /> : <Copy size={13} />}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="tb-liquid-qr-empty">
              {universalUpiId ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', width: '100%' }}>
                  <span style={{ fontSize: '12.5px', color: '#D4D4D8' }}>
                    UPI ID: <strong className="tb-mono">{universalUpiId}</strong>
                  </span>
                  <button type="button" onClick={copyUpi} className="tb-liquid-upi-btn">
                    {copiedUpi ? <><Check size={13} color="#B8FF3B" /> Copied</> : <><Copy size={13} /> Copy</>}
                  </button>
                </div>
              ) : (
                <span>Universal QR not uploaded yet in Admin Settings. Use Payment Link or Instant Checkout below.</span>
              )}
            </div>
          )}
        </div>

        <div className="tb-liquid-actions">
          {item.paymentLink && (
            <a
              href={item.paymentLink}
              target="_blank"
              rel="noopener noreferrer"
              className="tb-liquid-btn-primary"
            >
              <span>Pay via Payment Link</span>
              <ExternalLink size={15} />
            </a>
          )}

          {item.productId && onInstantCheckout && (
            <button
              type="button"
              disabled={checkingOut}
              onClick={() => onInstantCheckout(item.productId)}
              className={item.paymentLink ? 'tb-liquid-btn-glass' : 'tb-liquid-btn-primary'}
            >
              <Zap size={15} />
              <span>
                {checkingOut
                  ? 'Activating Access...'
                  : user
                    ? 'Instant Activate & Unlock'
                    : 'Login & Activate Access'}
              </span>
            </button>
          )}
        </div>

        <div className="tb-liquid-foot">
          <ShieldCheck size={13} color="#B8FF3B" />
          <span>Encrypted ToolsBar Checkout • Support: connectoolsbar@gmail.com</span>
        </div>
      </aside>
    </div>
  );
}
