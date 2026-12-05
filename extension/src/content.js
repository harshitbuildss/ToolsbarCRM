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
    if (btn.classList.contains("loading") || btn.classList.contains("completed")) return;

    const productName = btn.getAttribute("data-productname");
    if (!productName) return;

    // Resolve auth token from button attribute, window, or localStorage
    let authToken = btn.getAttribute("data-token") || "";
    if (!authToken) {
      try {
        authToken = localStorage.getItem("toolsbar_clerk_token") || localStorage.getItem("toolsbar_token") || "";
      } catch {}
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
