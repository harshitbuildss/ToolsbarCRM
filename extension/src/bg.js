// ToolsBar Background Service Worker (Manifest V3)
const CRM_EXTENSION_API = "https://toolsbarcrm.vercel.app/api/client/extension";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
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
  let token = authToken || "";

  // If clicked inside an iframe without direct localStorage access, read token from parent tab
  if (!token && sender?.tab?.id) {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: sender.tab.id },
        func: () => localStorage.getItem("toolsbar_clerk_token") || localStorage.getItem("toolsbar_token") || ""
      });
      if (results?.[0]?.result) {
        token = results[0].result;
      }
    } catch {}
  }

  const headers = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(
    `${CRM_EXTENSION_API}/session/${encodeURIComponent(productName)}`,
    { headers, credentials: "include" }
  );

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
      if (cookie.domain && !cookie.hostOnly && !isHostPrefix) {
        cookieDetails.domain = cookie.domain;
      }
      if (["lax", "strict", "no_restriction"].includes(cookie.sameSite)) {
        cookieDetails.sameSite = cookie.sameSite;
      }
      if (cookie.expirationDate && !cookie.session) {
        cookieDetails.expirationDate = cookie.expirationDate;
      }
      try {
        await chrome.cookies.set(cookieDetails);
      } catch (err) {
        console.warn("[ToolsBar] Failed to set cookie:", cookie.name, err);
      }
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
