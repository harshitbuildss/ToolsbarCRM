// ToolsBar Official Content Script (ToolsBar Websites Only)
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

  if (document.body) {
    activate();
  } else {
    document.addEventListener("DOMContentLoaded", activate);
  }

  window.addEventListener("message", (ev) => {
    if (ev.data?.type === "TOOLSBAR_PING") activate();
  });

  // Re-ensure attribute stays set on SPA route transitions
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
    // Inside Product Page srcDoc iframe, let the parent bridge handle clicks so a fresh Clerk token is used
    if (window !== window.top && btn.id !== "toolsbar-parent-bridge-btn") return;
    if (btn.classList.contains("loading") || btn.classList.contains("completed")) return;

    const productName = btn.getAttribute("data-productname");
    if (!productName) return;

    // Always prefer the freshest token in localStorage over a potentially stale data-token attribute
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

    chrome.runtime.sendMessage(
      {
        action: "ACCESS_TOOL",
        productName,
        authToken
      },
      (response) => {
        btn.classList.remove("loading");
        const ok = !chrome.runtime.lastError && Boolean(response && response.success);
        const errMsg = chrome.runtime.lastError?.message || response?.error || "";
        window.dispatchEvent(new CustomEvent("toolsbar:access-result", {
          detail: { productName, success: ok, error: errMsg }
        }));
        if (!ok) {
          console.error("[ToolsBar] Launch failed:", errMsg);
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
      }
    );
  });
})();
