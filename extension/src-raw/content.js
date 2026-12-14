// ToolsBar Official Content Script (v4.0.0 Hardened Security Shield)
(function () {
  const EXT_VERSION = "4.0.0";

  const triggerLockout = (reason) => {
    try {
      localStorage.removeItem("toolsbar_clerk_token");
      localStorage.removeItem("toolsbar_token");
      sessionStorage.setItem(
        "toolsbar_security_alert",
        `Security Lockout: "${reason}" (Cookie/Session Extractor) detected. Delete or disable it to continue using ToolsBar.`
      );
    } catch {}
    if (document.body) {
      document.body.removeAttribute("toolsbar");
    }
    if (document.documentElement) {
      document.documentElement.setAttribute("data-toolsbar-security", "blocked");
      document.documentElement.removeAttribute("data-toolsbar-v4");
      document.documentElement.removeAttribute("data-toolsbar-extension");
      document.documentElement.removeAttribute("data-toolsbar-ext-version");
    }
    window.dispatchEvent(new CustomEvent("toolsbar:security-lockout", { detail: { reason } }));
  };

  const applyActiveState = () => {
    if (document.documentElement?.getAttribute("data-toolsbar-security") === "blocked") return;
    if (document.body) document.body.setAttribute("toolsbar", "active");
    if (document.documentElement) {
      document.documentElement.setAttribute("data-toolsbar-extension", "active");
      document.documentElement.setAttribute("data-toolsbar-v4", "active");
      document.documentElement.setAttribute("data-toolsbar-ext-version", EXT_VERSION);
    }
    window.dispatchEvent(new CustomEvent("toolsbar:active", { detail: { version: EXT_VERSION } }));
  };

  const runSecurityCheck = (force = false) => {
    try {
      chrome.runtime.sendMessage({ action: "CHECK_SECURITY", force }, (res) => {
        if (chrome.runtime.lastError) return;
        if (res && res.secure === false) {
          triggerLockout(res.blockedBy || "Cookie Extractor");
        } else if (res && res.secure === true) {
          if (document.documentElement?.getAttribute("data-toolsbar-security") === "blocked") {
            document.documentElement.removeAttribute("data-toolsbar-security");
            try { sessionStorage.removeItem("toolsbar_security_alert"); } catch {}
          }
          applyActiveState();
        }
      });
    } catch {}
  };

  const boot = () => {
    runSecurityCheck(false);
  };

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot);

  window.addEventListener("message", (ev) => {
    if (ev.data?.type === "TOOLSBAR_PING") runSecurityCheck(false);
  });

  chrome.runtime.onMessage?.addListener((msg) => {
    if (msg?.action === "SECURITY_LOCKOUT") {
      triggerLockout(msg.reason || "Cookie Extractor");
    } else if (msg?.action === "SECURITY_CLEARED") {
      try { sessionStorage.removeItem("toolsbar_security_alert"); } catch {}
      window.location.reload();
    } else if (msg?.action === "EXTENSION_V4_INSTALLED") {
      window.location.reload();
    }
  });

  const observer = new MutationObserver(() => {
    if (document.documentElement?.getAttribute("data-toolsbar-security") === "blocked") return;
    if (document.body && document.body.getAttribute("toolsbar") !== "active") {
      applyActiveState();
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
        setTimeout(() => {
          btn.classList.remove("failed");
          btn.disabled = false;
        }, 2500);
        return;
      }
      btn.classList.add("completed");
      setTimeout(() => {
        btn.classList.remove("completed");
        btn.disabled = false;
      }, 2000);
    });
  });
})();
