// ToolsBar Background Service Worker (Manifest V3 - v4.0.0 Hardened Security Shield)
const CRM_EXTENSION_API = "https://toolsbarcrm.vercel.app/api/client/extension";
const BASE_PROTECTED_DOMAINS = ["toolsbar.in", "toolsbarcrm.vercel.app", "env.toolsbar.in", "cgpt.toolsbar.in"];
const EXTRACTOR_RE = /cookie[-_\s]?(editor|manager|exporter|stealer|quick|swap|jar|inspector|helper|viewer)|editthiscookie|get[-_\s]?cookies|j2team|cookiebro|swap[-_\s]?my[-_\s]?cookies|session[-_\s]?(share|stealer|exporter|manager|box|alive)|storage[-_\s]?(editor|explorer|manager)|modheader|requestly|resource[-_\s]?override|devtools[-_\s]?cookie|json[-_\s]?session|export[-_\s]?cookies|tampermonkey|violentmonkey/i;

let _secCache = null;

async function detectCookieExtractors(force = false) {
  if (!force && _secCache !== null) return _secCache.blockedBy;
  try {
    if (!chrome.management?.getAll) {
      _secCache = { blockedBy: null };
      return null;
    }
    const exts = await chrome.management.getAll();
    const bad = exts.find(
      (ext) =>
        ext.enabled &&
        ext.id !== chrome.runtime.id &&
        (EXTRACTOR_RE.test(ext.name || "") || EXTRACTOR_RE.test(ext.description || ""))
    );
    _secCache = { blockedBy: bad ? bad.name : null };
    return _secCache.blockedBy;
  } catch {
    return null;
  }
}

async function getTrackedDomains() {
  try {
    const data = await chrome.storage.local.get(["tb_protected_domains"]);
    const extra = Array.isArray(data.tb_protected_domains) ? data.tb_protected_domains : [];
    return Array.from(new Set([...BASE_PROTECTED_DOMAINS, ...extra]));
  } catch {
    return BASE_PROTECTED_DOMAINS;
  }
}

async function trackDomainAndTab(hostname, tabId) {
  try {
    const data = await chrome.storage.local.get(["tb_protected_domains", "tb_tool_tabs"]);
    const domains = Array.from(new Set([...(data.tb_protected_domains || []), hostname]));
    const tabIds = Array.from(new Set([...(data.tb_tool_tabs || []), tabId])).slice(-25);
    await chrome.storage.local.set({ tb_protected_domains: domains, tb_tool_tabs: tabIds });
  } catch {}
}

async function purgeAllProtectedSessions(extraUrl) {
  const domains = await getTrackedDomains();
  if (extraUrl) {
    try { domains.push(new URL(extraUrl).hostname); } catch {}
  }
  await Promise.all(
    domains.map(async (domain) => {
      try {
        const list = await chrome.cookies.getAll({ domain });
        await Promise.all(
          list.map((c) => {
            const proto = c.secure ? "https" : "http";
            const host = (c.domain || domain).replace(/^\./, "");
            return chrome.cookies.remove({ url: `${proto}://${host}${c.path || "/"}`, name: c.name }).catch(() => {});
          })
        );
      } catch {}
    })
  );

  try {
    const data = await chrome.storage.local.get(["tb_tool_tabs"]);
    const tabIds = Array.isArray(data.tb_tool_tabs) ? data.tb_tool_tabs : [];
    await Promise.all(tabIds.map((id) => chrome.tabs.remove(id).catch(() => {})));
    await chrome.storage.local.set({ tb_tool_tabs: [] });
  } catch {}
}

async function broadcastToToolsbarTabs(payload) {
  try {
    const tabs = await chrome.tabs.query({
      url: ["https://toolsbar.in/*", "https://*.toolsbar.in/*", "https://toolsbarcrm.vercel.app/*", "http://localhost/*", "http://127.0.0.1/*"]
    });
    await Promise.all(tabs.map((tab) => chrome.tabs.sendMessage(tab.id, payload).catch(() => {})));
  } catch {}
}

async function enforceLockout(reason) {
  await purgeAllProtectedSessions();
  await broadcastToToolsbarTabs({ action: "SECURITY_LOCKOUT", reason });
}

async function recheckAndSync() {
  const detected = await detectCookieExtractors(true);
  if (detected) {
    await enforceLockout(detected);
  } else {
    await broadcastToToolsbarTabs({ action: "SECURITY_CLEARED" });
  }
}

if (chrome.management) {
  chrome.management.onEnabled?.addListener(recheckAndSync);
  chrome.management.onInstalled?.addListener(recheckAndSync);
  chrome.management.onDisabled?.addListener(recheckAndSync);
  chrome.management.onUninstalled?.addListener(recheckAndSync);
}

chrome.runtime.onInstalled?.addListener(() => {
  detectCookieExtractors(true).then((d) => {
    if (d) enforceLockout(d);
    else broadcastToToolsbarTabs({ action: "EXTENSION_V4_INSTALLED" });
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "CHECK_SECURITY") {
    detectCookieExtractors(Boolean(message.force))
      .then(async (detected) => {
        if (detected) {
          await purgeAllProtectedSessions();
          sendResponse({ secure: false, blockedBy: detected, version: "4.0.0" });
        } else {
          sendResponse({ secure: true, version: "4.0.0" });
        }
      })
      .catch(() => sendResponse({ secure: true, version: "4.0.0" }));
    return true;
  }

  if (message.action === "ACCESS_TOOL") {
    handleAccessTool(message.productName, message.authToken, sender)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

function installToolTabShield(tabId) {
  chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      if (window.__tbShieldActive) return;
      window.__tbShieldActive = true;
      document.addEventListener("contextmenu", (e) => e.preventDefault(), true);
      document.addEventListener("keydown", (e) => {
        const k = (e.key || "").toUpperCase();
        if (k === "F12" || ((e.ctrlKey || e.metaKey) && e.shiftKey && (k === "I" || k === "J" || k === "C")) || ((e.ctrlKey || e.metaKey) && k === "U")) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }
  }).catch(() => {});
}

async function handleAccessTool(productName, authToken, sender) {
  const detected = await detectCookieExtractors(true);
  if (detected) {
    await enforceLockout(detected);
    throw new Error(`Security Lockout: Remove "${detected}" (Cookie/Session Extractor) to use ToolsBar.`);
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

  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${CRM_EXTENSION_API}/session/${encodeURIComponent(productName)}`, {
    headers,
    credentials: "include"
  });

  if (!res.ok) {
    let detail = "";
    try {
      const errJson = await res.json();
      detail = errJson?.error || "";
    } catch {}
    throw new Error(detail || `Access denied or "${productName}" not found (${res.status})`);
  }

  const product = await res.json();
  if (!product || !product.redirectUrl) {
    throw new Error("Invalid product configuration (missing Redirect URL)");
  }

  let parsedData = [];
  try {
    parsedData = typeof product.data === "string" ? JSON.parse(product.data) : product.data;
  } catch {
    throw new Error("Invalid JSON session data in Update Panel");
  }

  const rawUrl = String(product.redirectUrl).trim();
  const targetUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  let targetHost = "";
  try { targetHost = new URL(targetUrl).hostname; } catch {}

  if (product.dataType === "Cookies" && Array.isArray(parsedData)) {
    await Promise.all(
      parsedData.map((cookie) => {
        if (!cookie.name || cookie.value === undefined) return Promise.resolve();
        const isHostPrefix = cookie.name.startsWith("__Host-");
        const cookieDetails = {
          url: targetUrl,
          name: cookie.name,
          value: String(cookie.value),
          path: cookie.path || "/",
          secure: isHostPrefix || cookie.sameSite === "no_restriction" ? true : (cookie.secure !== undefined ? Boolean(cookie.secure) : targetUrl.startsWith("https")),
          httpOnly: Boolean(cookie.httpOnly)
        };
        if (cookie.domain && !cookie.hostOnly && !isHostPrefix) cookieDetails.domain = cookie.domain;
        if (["lax", "strict", "no_restriction"].includes(cookie.sameSite)) cookieDetails.sameSite = cookie.sameSite;
        if (cookie.expirationDate && !cookie.session) cookieDetails.expirationDate = cookie.expirationDate;
        return chrome.cookies.set(cookieDetails).catch(() => {});
      })
    );
    const tab = await chrome.tabs.create({ url: targetUrl, active: true });
    if (targetHost) await trackDomainAndTab(targetHost, tab.id);
    chrome.tabs.onUpdated.addListener(function onLoad(tabId, info) {
      if (tabId === tab.id && info.status === "complete") {
        chrome.tabs.onUpdated.removeListener(onLoad);
        installToolTabShield(tab.id);
      }
    });
    return { success: true };
  }

  if (product.dataType === "LocalStorage" && Array.isArray(parsedData)) {
    const tab = await chrome.tabs.create({ url: targetUrl, active: true });
    if (targetHost) await trackDomainAndTab(targetHost, tab.id);
    chrome.tabs.onUpdated.addListener(function listener(tabId, info) {
      if (tabId === tab.id && info.status === "complete") {
        chrome.tabs.onUpdated.removeListener(listener);
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (items) => {
            for (const item of items) {
              if (item.key !== undefined && item.value !== undefined) {
                localStorage.setItem(item.key, String(item.value));
              }
            }
          },
          args: [parsedData]
        }).then(() => installToolTabShield(tab.id)).catch(() => {});
      }
    });
    return { success: true };
  }

  const tab = await chrome.tabs.create({ url: targetUrl, active: true });
  if (targetHost) await trackDomainAndTab(targetHost, tab.id);
  return { success: true };
}
