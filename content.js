// ============================================================
// Content Script – EduSo AI Solver
// Injects floating AI assistant panel into eduso.vn pages
// Works on desktop + Firefox for Android
// ============================================================

(function () {
  "use strict";
  if (window.__edusoAiInjected) return;
  window.__edusoAiInjected = true;

  // ─── State ───────────────────────────────────────────────────
  let panelOpen = false;
  let currentAnswer = "";
  let isLoading = false;

  // ─── Create UI ───────────────────────────────────────────────
  function createPanel() {
    const fab = document.createElement("div");
    fab.id = "eduso-ai-fab";
    fab.title = "EduSo AI Solver";
    fab.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L13.09 8.26L19 6L15.45 11L21 12L15.45 13L19 18L13.09 15.74L12 22L10.91 15.74L5 18L8.55 13L3 12L8.55 11L5 6L10.91 8.26L12 2Z"
          fill="white" stroke="white" stroke-width="0.5"/>
      </svg>`;
    fab.addEventListener("click", togglePanel);

    const panel = document.createElement("div");
    panel.id = "eduso-ai-panel";
    panel.innerHTML = `
      <div id="eai-header">
        <div id="eai-title">
          <span id="eai-logo">✦</span>
          <span>EduSo AI Solver</span>
        </div>
        <div id="eai-header-actions">
          <button id="eai-settings-btn" title="Cài đặt">⚙</button>
          <button id="eai-close-btn" title="Đóng">✕</button>
        </div>
      </div>

      <!-- Settings View -->
      <div id="eai-settings-view" class="eai-view" style="display:none">
        <div class="eai-settings-body">
          <p class="eai-label">🔑 Gemini API Key</p>
          <input id="eai-api-key" type="password" placeholder="AIza..." autocomplete="off"/>
          <div id="eai-key-status"></div>
          <div class="eai-btn-row">
            <button id="eai-test-btn" class="eai-btn-secondary">Kiểm tra</button>
            <button id="eai-save-btn" class="eai-btn-primary">Lưu</button>
          </div>
          <div class="eai-help">
            <b>Cách lấy API Key:</b><br>
            1. Truy cập <a href="https://aistudio.google.com/app/apikey" target="_blank">aistudio.google.com</a><br>
            2. Nhấn "Create API key"<br>
            3. Copy và dán vào ô trên
          </div>
        </div>
      </div>

      <!-- Main View -->
      <div id="eai-main-view" class="eai-view">
        <div id="eai-question-area">
          <p class="eai-label">📝 Câu hỏi / Nội dung bài tập</p>
          <textarea id="eai-question-input"
            placeholder="Tự động nhận câu hỏi từ trang web... hoặc nhập/dán câu hỏi vào đây"
            rows="4"></textarea>
          <div id="eai-auto-info"></div>
          <div class="eai-btn-row">
            <button id="eai-capture-btn" class="eai-btn-secondary" title="Chụp câu hỏi từ trang">
              🔍 Quét trang
            </button>
            <button id="eai-solve-btn" class="eai-btn-primary">
              ✦ Giải bài
            </button>
          </div>
        </div>

        <div id="eai-answer-area" style="display:none">
          <div id="eai-answer-header">
            <span>💡 Đáp án</span>
            <div>
              <button id="eai-copy-btn" class="eai-btn-icon" title="Copy">📋</button>
              <button id="eai-clear-btn" class="eai-btn-icon" title="Làm mới">🔄</button>
            </div>
          </div>
          <div id="eai-answer-content"></div>
        </div>

        <div id="eai-loading" style="display:none">
          <div class="eai-spinner"></div>
          <span>Đang giải bài với Gemini AI...</span>
        </div>
      </div>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    bindEvents(fab, panel);
    loadSettings();
    autoDetectQuestion();
  }

  // ─── Toggle panel ─────────────────────────────────────────
  function togglePanel() {
    panelOpen = !panelOpen;
    const panel = document.getElementById("eduso-ai-panel");
    const fab = document.getElementById("eduso-ai-fab");
    panel.classList.toggle("open", panelOpen);
    fab.classList.toggle("active", panelOpen);
    if (panelOpen) autoDetectQuestion();
  }

  // ─── Bind events ─────────────────────────────────────────
  function bindEvents(fab, panel) {
    panel.querySelector("#eai-close-btn").addEventListener("click", () => {
      panelOpen = false;
      panel.classList.remove("open");
      fab.classList.remove("active");
    });

    panel.querySelector("#eai-settings-btn").addEventListener("click", toggleSettings);
    panel.querySelector("#eai-save-btn").addEventListener("click", saveSettings);
    panel.querySelector("#eai-test-btn").addEventListener("click", testApiKey);
    panel.querySelector("#eai-solve-btn").addEventListener("click", solveQuestion);
    panel.querySelector("#eai-capture-btn").addEventListener("click", () => {
      autoDetectQuestion(true);
    });
    panel.querySelector("#eai-copy-btn").addEventListener("click", copyAnswer);
    panel.querySelector("#eai-clear-btn").addEventListener("click", clearAnswer);

    // Auto-detect on Ctrl+Shift+E
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === "E") {
        togglePanel();
      }
    });
  }

  // ─── Settings ─────────────────────────────────────────────
  function toggleSettings() {
    const sv = document.getElementById("eai-settings-view");
    const mv = document.getElementById("eai-main-view");
    const showing = sv.style.display !== "none";
    sv.style.display = showing ? "none" : "block";
    mv.style.display = showing ? "block" : "none";
  }

  function loadSettings() {
    browser.storage.local.get("geminiApiKey").then(({ geminiApiKey }) => {
      if (geminiApiKey) {
        document.getElementById("eai-api-key").value = geminiApiKey;
        setKeyStatus("✅ Đã lưu API Key", "success");
      }
    });
  }

  function saveSettings() {
    const key = document.getElementById("eai-api-key").value.trim();
    if (!key) {
      setKeyStatus("⚠️ Vui lòng nhập API Key", "warn");
      return;
    }
    browser.storage.local.set({ geminiApiKey: key }).then(() => {
      setKeyStatus("✅ Đã lưu thành công!", "success");
      setTimeout(toggleSettings, 1200);
    });
  }

  async function testApiKey() {
    const key = document.getElementById("eai-api-key").value.trim();
    if (!key) { setKeyStatus("⚠️ Nhập key trước", "warn"); return; }
    setKeyStatus("⏳ Đang kiểm tra...", "info");

    // Save temporarily to use in background
    await browser.storage.local.set({ geminiApiKey: key });
    const resp = await browser.runtime.sendMessage({ action: "testApiKey", apiKey: key });
    if (resp.ok) {
      setKeyStatus("✅ API Key hợp lệ!", "success");
    } else {
      setKeyStatus("❌ API Key không hợp lệ hoặc hết quota", "error");
    }
  }

  function setKeyStatus(msg, type) {
    const el = document.getElementById("eai-key-status");
    el.textContent = msg;
    el.className = "eai-key-status eai-status-" + type;
  }

  // ─── Auto-detect question ─────────────────────────────────
  function autoDetectQuestion(showFeedback = false) {
    // First try: user's selected text
    const selected = window.getSelection().toString().trim();
    if (selected && selected.length > 10) {
      setQuestionInput(selected);
      setAutoInfo("✅ Đã lấy từ vùng bôi chọn");
      return;
    }

    // EduSo specific: lấy toàn bộ nội dung câu hỏi hiện tại
    // Bao gồm: tiêu đề phần + nội dung câu + các đáp án
    let questionText = "";

    // Lấy tiêu đề phần (xanh lá)
    const partTitle = document.querySelector(
      ".question-title, .part-title, h2, h3, [class*='title'], .text-green-600, .text-teal-600"
    );

    // Lấy câu hỏi hiện tại đang hiển thị
    const questionSelectors = [
      // EduSo practice page
      ".question-content",
      ".question-body",
      "[class*='question-text']",
      "[class*='QuestionText']",
      "[class*='questionContent']",
      // Các div chứa câu hỏi
      ".content-question",
      ".quiz-content",
    ];

    let questionEl = null;
    for (const sel of questionSelectors) {
      questionEl = document.querySelector(sel);
      if (questionEl) break;
    }

    // Lấy các đáp án (A, B, C, D)
    const answerSelectors = [
      "[class*='answer']",
      "[class*='option']",
      "[class*='choice']",
      ".radio-label",
      "label",
    ];

    let answers = [];
    for (const sel of answerSelectors) {
      const els = document.querySelectorAll(sel);
      if (els.length >= 2) {
        els.forEach((el) => {
          const t = el.innerText?.trim();
          if (t && t.length > 1 && t.length < 300) answers.push(t);
        });
        if (answers.length >= 2) break;
      }
    }

    // Ghép lại
    if (partTitle) questionText += partTitle.innerText.trim() + "\n\n";
    if (questionEl) questionText += questionEl.innerText.trim() + "\n\n";
    if (answers.length) questionText += "Các đáp án:\n" + answers.join("\n");

    // Fallback: lấy toàn bộ vùng nội dung chính
    if (!questionText.trim() || questionText.length < 30) {
      const mainArea = document.querySelector(
        "main, .main, #main, .content, article, [class*='exam'], [class*='test'], [class*='practice']"
      );
      if (mainArea) {
        const t = mainArea.innerText?.trim();
        if (t && t.length > 30 && t.length < 3000) questionText = t;
      }
    }

    // Last resort: scan all visible text blocks
    if (!questionText.trim()) {
      const allEls = document.querySelectorAll("p, h2, h3, li, span, div");
      for (const el of allEls) {
        const t = el.innerText?.trim();
        if (t && t.length > 40 && t.length < 2000 && /[?？\w]/.test(t)) {
          if (!questionText || t.length > questionText.length) questionText = t;
        }
      }
    }

    if (questionText.trim()) {
      setQuestionInput(questionText.trim());
      setAutoInfo("🔍 Đã tự động nhận câu hỏi từ trang");
    } else if (showFeedback) {
      setAutoInfo("⚠️ Không tìm thấy – hãy bôi chọn hoặc nhập thủ công");
    }
  }

  function setQuestionInput(text) {
    const el = document.getElementById("eai-question-input");
    if (el) el.value = text;
  }

  function setAutoInfo(msg) {
    const el = document.getElementById("eai-auto-info");
    if (el) el.textContent = msg;
  }

  // ─── Solve ────────────────────────────────────────────────
  async function solveQuestion() {
    if (isLoading) return;
    const question = document.getElementById("eai-question-input").value.trim();
    if (!question) {
      showAnswer("⚠️ Hãy nhập hoặc quét câu hỏi trước!");
      return;
    }

    isLoading = true;
    showLoading(true);
    clearAnswer();

    try {
      const resp = await browser.runtime.sendMessage({
        action: "solveQuestion",
        question,
        lang: "vi",
      });

      if (resp.ok) {
        currentAnswer = resp.answer;
        showAnswer(formatAnswer(resp.answer));
      } else {
        showAnswer("❌ " + resp.error);
      }
    } catch (e) {
      showAnswer("❌ Lỗi kết nối: " + e.message);
    } finally {
      isLoading = false;
      showLoading(false);
    }
  }

  function formatAnswer(text) {
    // Simple markdown-like formatting
    return text
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/^### (.+)$/gm, "<h4>$1</h4>")
      .replace(/^## (.+)$/gm, "<h3>$1</h3>")
      .replace(/^# (.+)$/gm, "<h3>$1</h3>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\n{2,}/g, "<br><br>")
      .replace(/\n/g, "<br>");
  }

  function showAnswer(html) {
    const area = document.getElementById("eai-answer-area");
    const content = document.getElementById("eai-answer-content");
    area.style.display = "block";
    content.innerHTML = html;
  }

  function clearAnswer() {
    const area = document.getElementById("eai-answer-area");
    const content = document.getElementById("eai-answer-content");
    area.style.display = "none";
    content.innerHTML = "";
    currentAnswer = "";
  }

  function showLoading(show) {
    document.getElementById("eai-loading").style.display = show ? "flex" : "none";
    document.getElementById("eai-solve-btn").disabled = show;
  }

  function copyAnswer() {
    if (!currentAnswer) return;
    navigator.clipboard.writeText(currentAnswer).then(() => {
      const btn = document.getElementById("eai-copy-btn");
      btn.textContent = "✅";
      setTimeout(() => (btn.textContent = "📋"), 1500);
    });
  }

  // ─── MutationObserver: theo dõi câu hỏi thay đổi động ────
  function watchDynamicQuestions() {
    let debounceTimer = null;

    const observer = new MutationObserver((mutations) => {
      const relevant = mutations.some((m) => {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) {
            const text = node.innerText || "";
            if (text.length > 30) return true;
          }
        }
        if (m.type === "characterData") return true;
        return false;
      });

      if (!relevant) return;

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        autoDetectQuestion(false);
        setAutoInfo("🔄 Câu hỏi mới – nhấn Giải bài để tiếp tục!");
        clearAnswer();
      }, 600);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  // ─── Init ─────────────────────────────────────────────────
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      createPanel();
      watchDynamicQuestions();
    });
  } else {
    createPanel();
    watchDynamicQuestions();
  }

  // Listen for popup-triggered solve
  browser.runtime.onMessage.addListener((msg) => {
    if (msg.action === "openPanel") {
      if (!panelOpen) togglePanel();
    }
  });
})();
