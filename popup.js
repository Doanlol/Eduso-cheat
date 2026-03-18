// popup.js – EduSo AI Solver

document.addEventListener("DOMContentLoaded", async () => {
  const apiInput = document.getElementById("api-key-input");
  const saveBtn  = document.getElementById("save-key-btn");
  const keyMsg   = document.getElementById("key-msg");
  const siteDot  = document.getElementById("site-dot");
  const siteStatus = document.getElementById("site-status");
  const onEdusoView  = document.getElementById("on-eduso-view");
  const notEdusoView = document.getElementById("not-eduso-view");
  const openPanelBtn = document.getElementById("open-panel-btn");

  // ── Load saved key ────────────────────────────────────────
  const { geminiApiKey } = await browser.storage.local.get("geminiApiKey");
  if (geminiApiKey) {
    apiInput.value = geminiApiKey;
    showMsg("✅ Đã lưu API Key", "success");
  }

  // ── Check current tab ─────────────────────────────────────
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url || "";
  const isEduso = url.includes("eduso.vn");

  if (isEduso) {
    siteDot.className = "dot green";
    siteStatus.textContent = "Đang ở EduSo – AI sẵn sàng!";
    onEdusoView.style.display = "block";
    notEdusoView.style.display = "none";
  } else {
    siteDot.className = "dot gray";
    siteStatus.textContent = "Chưa ở trang EduSo";
    onEdusoView.style.display = "none";
    notEdusoView.style.display = "block";
  }

  // ── Open panel in page ────────────────────────────────────
  if (openPanelBtn) {
    openPanelBtn.addEventListener("click", async () => {
      await browser.tabs.sendMessage(tab.id, { action: "openPanel" });
      window.close();
    });
  }

  // ── Save key ──────────────────────────────────────────────
  saveBtn.addEventListener("click", async () => {
    const key = apiInput.value.trim();
    if (!key) {
      showMsg("⚠️ Hãy nhập API Key", "error");
      return;
    }

    showMsg("⏳ Đang kiểm tra...", "info");

    const resp = await browser.runtime.sendMessage({
      action: "testApiKey",
      apiKey: key,
    });

    if (resp.ok) {
      await browser.storage.local.set({ geminiApiKey: key });
      showMsg("✅ Hợp lệ và đã lưu!", "success");
    } else {
      showMsg("❌ API Key không hợp lệ – kiểm tra lại", "error");
    }
  });

  apiInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") saveBtn.click();
  });

  function showMsg(text, type) {
    keyMsg.textContent = text;
    keyMsg.className = "msg " + type;
  }
});
