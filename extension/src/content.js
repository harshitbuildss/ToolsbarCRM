// ToolsBar Official Content Script (v3.0.0 Security Shield)
(function () {
  const triggerLockout = (reason) => {
    try {
      localStorage.removeItem("toolsbar_clerk_token");
      localStorage.removeItem("toolsbar_token");
      sessionStorage.setItem("toolsbar_security_alert", `Security Lockout: "${reason}" (Cookie Editor) detected. Disable it to continue.`);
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
        if (res && res.secure === false) {
          triggerLockout(res.blockedBy || "Cookie Editor");
        }
      });
    } catch {}
  };

  const activate = () => {
    if (document.body) {
      document.body.setAttribute("toolsbar", "active");
    }
    if (document.documentElement) {
      document.documentElement.setAttribute("data-toolsbar-extension", "active");
    }
    window.dispatchEvent(new CustomEvent("toolsbar:active"));
    runSecurityCheck();
  };

  if (document.body) activate();
  else document.addEventListener("DOMContentLoaded", activate);

  window.addEventListener("message", (ev) => {
    if (ev.data?.type === "TOOLSBAR_PING") activate();
  });

  chrome.runtime.onMessage?.addListener((msg) => {
    if (msg?.action === "SECURITY_LOCKOUT") {
      triggerLockout(msg.reason || "Cookie Editor");
    }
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
    if (!authToken) {
      authToken = btn.getAttribute("data-token") || "";
    }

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
