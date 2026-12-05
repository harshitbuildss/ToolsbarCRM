import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { Puzzle, Copy, Download, ExternalLink } from 'lucide-react';

const MANIFEST_CODE = `{
  "name": "ToolsBar",
  "description": "ToolsBar — Official 1-click session extension exclusively for ToolsBar CRM & Members Dashboard.",
  "version": "2.1.0",
  "manifest_version": 3,
  "action": { "default_title": "ToolsBar Extension" },
  "background": { "service_worker": "./src/bg.js" },
  "content_scripts": [
    {
      "matches": [
        "https://toolsbarcrm.vercel.app/*",
        "https://*.toolsbar.vercel.app/*",
        "http://localhost/*",
        "http://127.0.0.1/*"
      ],
      "js": ["./src/content.js"],
      "run_at": "document_idle",
      "all_frames": true,
      "match_about_blank": true,
      "match_origin_as_fallback": true
    }
  ],
  "permissions": ["tabs", "storage", "activeTab", "cookies", "scripting"],
  "host_permissions": ["<all_urls>"]
}`;

const CONTENT_JS = `// ToolsBar Official Content Script (ToolsBar Websites Only)
(function () {
  const activate = () => {
    if (document.body) {
      document.body.setAttribute("toolsbar", "active");
    }
    if (document.documentElement) {
      document.documentElement.setAttribute("data-toolsbar-extension", "active");
    }
    window.dispatchEvent(new CustomEvent("toolsbar:active"));
  };

  if (document.body) activate();
  else document.addEventListener("DOMContentLoaded", activate);

  const observer = new MutationObserver(() => {
    if (document.body && document.body.getAttribute("toolsbar") !== "active") {
      document.body.setAttribute("toolsbar", "active");
    }
  });
  if (document.documentElement) {
    observer.observe(document.documentElement, { childList: true, subtree: false });
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".access_btn");
    if (!btn) return;
    if (btn.classList.contains("loading") || btn.classList.contains("completed")) return;

    const productName = btn.getAttribute("data-productname");
    if (!productName) return;

    let authToken = btn.getAttribute("data-token") || "";
    if (!authToken) {
      try {
        authToken = localStorage.getItem("toolsbar_clerk_token") || localStorage.getItem("toolsbar_token") || "";
      } catch {}
    }

    btn.classList.remove("failed", "completed");
    btn.classList.add("loading");
    btn.disabled = true;

    chrome.runtime.sendMessage({ action: "ACCESS_TOOL", productName, authToken }, (response) => {
      btn.classList.remove("loading");
      if (chrome.runtime.lastError || !response || !response.success) {
        btn.classList.add("failed");
        setTimeout(() => {
          btn.classList.remove("failed");
          btn.disabled = false;
        }, 3000);
        return;
      }
      btn.classList.add("completed");
    });
  });
})();`;

const BG_JS = `// ToolsBar Background Service Worker (Manifest V3)
const CRM_EXTENSION_API = "https://toolsbarcrm.vercel.app/api/client/extension";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "ACCESS_TOOL") {
    handleAccessTool(message.productName, message.authToken, sender)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleAccessTool(productName, authToken, sender) {
  let token = authToken || "";
  if (!token && sender?.tab?.id) {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: sender.tab.id },
        func: () => localStorage.getItem("toolsbar_clerk_token") || localStorage.getItem("toolsbar_token") || ""
      });
      if (results?.[0]?.result) token = results[0].result;
    } catch {}
  }

  const headers = token ? { Authorization: "Bearer " + token } : {};
  const res = await fetch(CRM_EXTENSION_API + "/session/" + encodeURIComponent(productName), { headers, credentials: "include" });
  if (!res.ok) throw new Error("Access denied or tool not found (" + res.status + ")");

  const product = await res.json();
  if (!product || !product.redirectUrl) throw new Error("Invalid product configuration");

  const parsedData = typeof product.data === "string" ? JSON.parse(product.data) : product.data;
  const targetUrl = product.redirectUrl;

  if (product.dataType === "Cookies" && Array.isArray(parsedData)) {
    for (const cookie of parsedData) {
      if (!cookie.name || cookie.value === undefined) continue;
      const details = {
        url: targetUrl,
        name: cookie.name,
        value: String(cookie.value),
        path: cookie.path || "/",
        secure: cookie.secure !== undefined ? Boolean(cookie.secure) : targetUrl.startsWith("https"),
        httpOnly: Boolean(cookie.httpOnly)
      };
      if (cookie.domain) details.domain = cookie.domain;
      if (cookie.expirationDate) details.expirationDate = cookie.expirationDate;
      try { await chrome.cookies.set(details); } catch {}
    }
    await chrome.tabs.create({ url: targetUrl });
    return { success: true };
  }

  if (product.dataType === "LocalStorage" && Array.isArray(parsedData)) {
    const tab = await chrome.tabs.create({ url: targetUrl });
    chrome.tabs.onUpdated.addListener(function listener(tabId, info) {
      if (tabId === tab.id && info.status === "complete") {
        chrome.tabs.onUpdated.removeListener(listener);
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (items) => {
            for (const item of items) {
              if (item.key !== undefined && item.value !== undefined) localStorage.setItem(item.key, String(item.value));
            }
          },
          args: [parsedData]
        });
      }
    });
    return { success: true };
  }

  await chrome.tabs.create({ url: targetUrl });
  return { success: true };
}`;

// Minimal pure-JS store-mode ZIP builder (no external dependencies)
function buildZipBlob(files) {
  const enc = new TextEncoder();
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[i] = c;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };

  const parts = [];
  const centrals = [];
  let offset = 0;

  for (const { name, content } of files) {
    const nameBytes = enc.encode(name);
    const dataBytes = enc.encode(content);
    const crc = crc32(dataBytes);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    parts.push(local, dataBytes);
    centrals.push(central);
    offset += local.length + dataBytes.length;
  }

  const centralSize = centrals.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  return new Blob([...parts, ...centrals, eocd], { type: 'application/zip' });
}

export default function AdminExtensionHub() {
  const [copied, setCopied] = useState(false);

  const downloadZip = () => {
    const blob = buildZipBlob([
      { name: 'manifest.json', content: MANIFEST_CODE },
      { name: 'src/content.js', content: CONTENT_JS },
      { name: 'src/bg.js', content: BG_JS }
    ]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'toolsbar-extension-v2.1.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="ToolsBar Chrome Extension (v2.1)" breadcrumb="Extension & Tools / Chrome Extension Hub">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>
          Official Manifest V3 Extension exclusively for <code>toolsbarcrm.vercel.app</code> (with <code>all_frames</code> + <code>match_about_blank</code> support for Product Pages).
        </p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/admin/update-panel" className="btn btn-outline btn-sm">Cookies Update Panel</Link>
          <Link to="/members-dashboard" className="btn btn-primary btn-sm"><ExternalLink size={14} /> Open Members Dashboard</Link>
        </div>
      </div>

      <div className="grid-cards-2" style={{ marginBottom: '20px' }}>
        <div className="saas-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Puzzle size={18} color="#7c3aed" /> How Extension & CRM Work Together
          </h3>
          <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#374151' }}>
            <li>Configure tool Cookies/LocalStorage in <Link to="/admin/update-panel" style={{ color: '#7c3aed', fontWeight: 600 }}>Cookies Update Panel</Link>.</li>
            <li>Extension activates automatically on <code>toolsbarcrm.vercel.app</code> (including inside full-viewport Product Pages `/p/:slug`).</li>
            <li>Clicking any <code>.access_btn</code> sends the member's Clerk token to <code>/api/client/extension/session/:productName</code>.</li>
            <li>The extension injects the session and opens the tool tab immediately.</li>
          </ol>
        </div>

        <div className="saas-card" style={{ padding: '22px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Download & Install in Chrome</h3>
          <ol style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#374151', marginBottom: '16px' }}>
            <li>Click <strong>Download ToolsBar Extension (.zip)</strong> below and extract it.</li>
            <li>Open <code>chrome://extensions</code> and enable <strong>Developer mode</strong>.</li>
            <li>Remove any older version, click <strong>Load unpacked</strong>, and select the extracted folder.</li>
          </ol>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={downloadZip} className="btn btn-primary btn-sm">
              <Download size={13} /> Download ToolsBar Extension (.zip)
            </button>
            <button onClick={() => { navigator.clipboard.writeText(MANIFEST_CODE); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="btn btn-outline btn-sm">
              <Copy size={13} /> {copied ? 'Copied!' : 'Copy Manifest'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
