// ToolsBar Background Service Worker (Manifest V3 - v3.0.0 Security Shield)
const CRM_EXTENSION_API = "https://toolsbarcrm.vercel.app/api/client/extension";
const COOKIE_STEALER_RE = /cookie[-_\s]?(editor|manager|exporter|stealer|quick|swap|jar)|editthiscookie|get[-_\s]?cookies|j2team/i;

async function detectCookieStealers() {
  try {
    if (!chrome.management?.getAll) return null;
    const exts = await chrome.management.getAll();
    const bad = exts.find(
      (ext) =>
        ext.enabled &&
        ext.id !== chrome.runtime.id &&
        (COOKIE_STEALER_RE.test(ext.name || "") || COOKIE_STEALER_RE.test(ext.description || ""))
    );
    return bad ? bad.name : null;
  } catch {
    return null;
  }
}

async function purgeProtectedCookies(extraUrl) {
  const domains = ["toolsbar.in", "toolsbarcrm.vercel.app", "env.toolsbar.in"];
  if (extraUrl) {
    try { domains.push(new URL(extraUrl).hostname); } catch {}
  }
  for (const domain of domains) {
    try {
      const list = await chrome.cookies.getAll({ domain });
      for (const c of list) {
        const proto = c.secure ? "https" : "http";
        const host = (c.domain || domain).replace(/^\./, "");
        await chrome.cookies.remove({ url: `${proto}://${host}${c.path || "/"}`, name: c.name });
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
  chrome.management.onEnabled?.addListener(async () => {
    const detected = await detectCookieStealers();
    if (detected) await notifyAllTabsLockout(detected);
  });
  chrome.management.onInstalled?.addListener(async () => {
    const detected = await detectCookieStealers();
    if (detected) await notifyAllTabsLockout(detected);
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "CHECK_SECURITY") {
    detectCookieStealers()
      .then(async (detected) => {
        if (detected) {
          await purgeProtectedCookies();
          sendResponse({ secure: false, blockedBy: detected });
        } else {
          sendResponse({ secure: true });
        }
      })
      .catch(() => sendResponse({ secure: true }));
    return true;
  }

  if (message.action === "ACCESS_TOOL") {
    handleAccessTool(message.productName, message.authToken, sender)
      .then((result) => sendResponse(result))
      .catch((err) => {
        console.error("[ToolsBar] Access error:", err);
        sendResponse({ success: false, error: err.message });
      });
    return true;
  }
});

async function handleAccessTool(productName, authToken, sender) {
  const detected = await detectCookieStealers();
  if (detected) {
    await notifyAllTabsLockout(detected);
    throw new Error(`Security Lockout: Disable "${detected}" (Cookie Editor) to launch tools.`);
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

  if (product.dataType === "Cookies" && Array.isArray(parsedData)) {
    for (const cookie of parsedData) {
      if (!cookie.name || cookie.value === undefined) continue;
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
      try { await chrome.cookies.set(cookieDetails); } catch {}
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
              if (item.key !== undefined && item.value !== undefined) {
                localStorage.setItem(item.key, String(item.value));
              }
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
}
