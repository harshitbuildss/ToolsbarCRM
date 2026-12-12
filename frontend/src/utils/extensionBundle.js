export const MANIFEST_CODE = `{
  "name": "ToolsBar",
  "description": "ToolsBar — Official 1-click session & anti-theft security extension (v3.0.0) for ToolsBar.in & Members Dashboard.",
  "version": "3.0.0",
  "manifest_version": 3,
  "action": { "default_title": "ToolsBar Security & Access Extension" },
  "background": { "service_worker": "./src/bg.js" },
  "content_scripts": [
    {
      "matches": [
        "https://toolsbar.in/*",
        "https://www.toolsbar.in/*",
        "https://*.toolsbar.in/*",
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
  "permissions": ["tabs", "storage", "activeTab", "cookies", "scripting", "management"],
  "host_permissions": ["<all_urls>"]
}`;

export const CONTENT_JS = `// ToolsBar Official Content Script (v3.0.0 Security Shield)
(function () {
  const triggerLockout = (reason) => {
    try {
      localStorage.removeItem("toolsbar_clerk_token");
      localStorage.removeItem("toolsbar_token");
      sessionStorage.setItem("toolsbar_security_alert", "Security Lockout: \\"" + reason + "\\" (Cookie Editor) detected. Disable it to continue.");
    } catch {}
    if (document.documentElement) {
      document.documentElement.setAttribute("data-toolsbar-security", "blocked");
    }
    window.dispatchEvent(new CustomEvent("toolsbar:security-lockout", { detail: { reason } }));
  };

  const runSecurityCheck = () => {
    try {
      chrome.runtime.sendMessage({ action: "CHECK_SECURITY" }, (res) => {
        if (chrome.runtime.lastError) return;
        if (res && res.secure === false) triggerLockout(res.blockedBy || "Cookie Editor");
      });
    } catch {}
  };

  const activate = () => {
    if (document.body) document.body.setAttribute("toolsbar", "active");
    if (document.documentElement) document.documentElement.setAttribute("data-toolsbar-extension", "active");
    window.dispatchEvent(new CustomEvent("toolsbar:active"));
    runSecurityCheck();
  };

  if (document.body) activate();
  else document.addEventListener("DOMContentLoaded", activate);

  window.addEventListener("message", (ev) => {
    if (ev.data?.type === "TOOLSBAR_PING") activate();
  });

  chrome.runtime.onMessage?.addListener((msg) => {
    if (msg?.action === "SECURITY_LOCKOUT") triggerLockout(msg.reason || "Cookie Editor");
  });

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
    if (window !== window.top && btn.id !== "toolsbar-parent-bridge-btn") return;
    if (btn.classList.contains("loading") || btn.classList.contains("completed")) return;

    const productName = btn.getAttribute("data-productname");
    if (!productName) return;

    let authToken = "";
    try {
      authToken = localStorage.getItem("toolsbar_clerk_token") || localStorage.getItem("toolsbar_token") || "";
    } catch {}
    if (!authToken) authToken = btn.getAttribute("data-token") || "";

    btn.classList.remove("failed", "completed");
    btn.classList.add("loading");
    btn.disabled = true;

    chrome.runtime.sendMessage({ action: "ACCESS_TOOL", productName, authToken }, (response) => {
      btn.classList.remove("loading");
      const ok = !chrome.runtime.lastError && Boolean(response && response.success);
      const errMsg = chrome.runtime.lastError?.message || response?.error || "";
      window.dispatchEvent(new CustomEvent("toolsbar:access-result", {
        detail: { productName, success: ok, error: errMsg }
      }));
      if (!ok) {
        if (errMsg) btn.title = errMsg;
        btn.classList.add("failed");
        setTimeout(() => { btn.classList.remove("failed"); btn.disabled = false; }, 2500);
        return;
      }
      btn.classList.add("completed");
      setTimeout(() => { btn.classList.remove("completed"); btn.disabled = false; }, 2000);
    });
  });
})();`;

export const BG_JS = `// ToolsBar Background Service Worker (Manifest V3 - v3.0.0 Security Shield)
const CRM_EXTENSION_API = "https://toolsbarcrm.vercel.app/api/client/extension";
const COOKIE_STEALER_RE = /cookie[-_\\s]?(editor|manager|exporter|stealer|quick|swap|jar)|editthiscookie|get[-_\\s]?cookies|j2team/i;

async function detectCookieStealers() {
  try {
    if (!chrome.management?.getAll) return null;
    const exts = await chrome.management.getAll();
    const bad = exts.find(
      (ext) => ext.enabled && ext.id !== chrome.runtime.id &&
        (COOKIE_STEALER_RE.test(ext.name || "") || COOKIE_STEALER_RE.test(ext.description || ""))
    );
    return bad ? bad.name : null;
  } catch { return null; }
}

async function purgeProtectedCookies(extraUrl) {
  const domains = ["toolsbar.in", "toolsbarcrm.vercel.app", "env.toolsbar.in"];
  if (extraUrl) { try { domains.push(new URL(extraUrl).hostname); } catch {} }
  for (const domain of domains) {
    try {
      const list = await chrome.cookies.getAll({ domain });
      for (const c of list) {
        const proto = c.secure ? "https" : "http";
        const host = (c.domain || domain).replace(/^\\./, "");
        await chrome.cookies.remove({ url: proto + "://" + host + (c.path || "/"), name: c.name });
      }
    } catch {}
  }
}

async function notifyAllTabsLockout(reason) {
  await purgeProtectedCookies();
  try {
    const tabs = await chrome.tabs.query({
      url: ["https://toolsbar.in/*", "https://*.toolsbar.in/*", "https://toolsbarcrm.vercel.app/*"]
    });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, { action: "SECURITY_LOCKOUT", reason }).catch(() => {});
    }
  } catch {}
}

if (chrome.management) {
  chrome.management.onEnabled?.addListener(async () => { const d = await detectCookieStealers(); if (d) await notifyAllTabsLockout(d); });
  chrome.management.onInstalled?.addListener(async () => { const d = await detectCookieStealers(); if (d) await notifyAllTabsLockout(d); });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "CHECK_SECURITY") {
    detectCookieStealers()
      .then(async (detected) => {
        if (detected) { await purgeProtectedCookies(); sendResponse({ secure: false, blockedBy: detected }); }
        else sendResponse({ secure: true });
      })
      .catch(() => sendResponse({ secure: true }));
    return true;
  }
  if (message.action === "ACCESS_TOOL") {
    handleAccessTool(message.productName, message.authToken, sender)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleAccessTool(productName, authToken, sender) {
  const detected = await detectCookieStealers();
  if (detected) {
    await notifyAllTabsLockout(detected);
    throw new Error("Security Lockout: Disable \\"" + detected + "\\" (Cookie Editor) to launch tools.");
  }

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
  if (!res.ok) {
    let detail = "";
    try { const errJson = await res.json(); detail = errJson?.error || ""; } catch {}
    throw new Error(detail || ("Access denied or tool not found (" + res.status + ")"));
  }

  const product = await res.json();
  if (!product || !product.redirectUrl) throw new Error("Invalid product configuration (missing Redirect URL)");

  const parsedData = typeof product.data === "string" ? JSON.parse(product.data) : product.data;
  const rawUrl = String(product.redirectUrl).trim();
  const targetUrl = /^https?:\\/\\//i.test(rawUrl) ? rawUrl : ("https://" + rawUrl);

  if (product.dataType === "Cookies" && Array.isArray(parsedData)) {
    for (const cookie of parsedData) {
      if (!cookie.name || cookie.value === undefined) continue;
      const isHostPrefix = cookie.name.startsWith("__Host-");
      const details = {
        url: targetUrl,
        name: cookie.name,
        value: String(cookie.value),
        path: cookie.path || "/",
        secure: isHostPrefix || cookie.sameSite === "no_restriction" ? true : (cookie.secure !== undefined ? Boolean(cookie.secure) : targetUrl.startsWith("https")),
        httpOnly: Boolean(cookie.httpOnly)
      };
      if (cookie.domain && !cookie.hostOnly && !isHostPrefix) details.domain = cookie.domain;
      if (["lax", "strict", "no_restriction"].includes(cookie.sameSite)) details.sameSite = cookie.sameSite;
      if (cookie.expirationDate && !cookie.session) details.expirationDate = cookie.expirationDate;
      try { await chrome.cookies.set(details); } catch {}
    }
    await chrome.tabs.create({ url: targetUrl, active: true });
    return { success: true };
  }

  if (product.dataType === "LocalStorage" && Array.isArray(parsedData)) {
    const tab = await chrome.tabs.create({ url: targetUrl, active: true });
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

export function downloadToolsbarExtensionZip() {
  const blob = buildZipBlob([
    { name: 'manifest.json', content: MANIFEST_CODE },
    { name: 'src/content.js', content: CONTENT_JS },
    { name: 'src/bg.js', content: BG_JS }
  ]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'toolsbar-chrome-extension-v3.0.0.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
