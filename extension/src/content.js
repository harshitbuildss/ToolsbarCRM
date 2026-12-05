// ToolsBar Content Script (Connected to Toolsbar CRM)
(function () {
  const activate = () => {
    if (document.body) {
      document.body.setAttribute("hubskit", "active");
      document.body.setAttribute("toolsbar", "active");
    }
  };

  if (document.body) {
    activate();
  } else {
    document.addEventListener("DOMContentLoaded", activate);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".access_btn");
    if (!btn) return;
    if (btn.classList.contains("loading") || btn.classList.contains("completed")) return;

    const productName = btn.getAttribute("data-productname");
    const db = btn.getAttribute("data-db") || "gbs";
    const authToken = btn.getAttribute("data-token") || localStorage.getItem("toolsbar_token") || "";

    if (!productName) return;

    btn.classList.remove("failed", "completed");
    btn.classList.add("loading");
    btn.disabled = true;

    chrome.runtime.sendMessage(
      {
        action: "ACCESS_TOOL",
        productName,
        db,
        authToken
      },
      (response) => {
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
      }
    );
  });
})();
