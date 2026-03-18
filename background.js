// ============================================================
// Background Script – EduSo AI Solver
// Handles Gemini API requests from content & popup scripts
// ============================================================

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent";

// ─── Message Router ──────────────────────────────────────────
browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "solveQuestion") {
    handleSolve(msg.question, msg.imageBase64, msg.lang)
      .then((answer) => sendResponse({ ok: true, answer }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // keep channel open for async
  }

  if (msg.action === "testApiKey") {
    testKey(msg.apiKey)
      .then((ok) => sendResponse({ ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
});

// ─── Core solver ─────────────────────────────────────────────
async function handleSolve(question, imageBase64, lang = "vi") {
  const { geminiApiKey } = await browser.storage.local.get("geminiApiKey");

  if (!geminiApiKey) {
    throw new Error(
      "⚠️ Chưa nhập API Key! Hãy mở extension và điền Gemini API Key vào phần Cài đặt."
    );
  }

  const systemPrompt =
    lang === "vi"
      ? `Bạn là trợ lý học tập thông minh, chuyên giải bài tập tiếng Anh cho học sinh Việt Nam trên nền tảng EduSo.
Hãy:
1. Đọc kỹ câu hỏi / bài tập
2. Đưa ra đáp án chính xác (in đậm hoặc dùng ký tự ▶)
3. Giải thích ngắn gọn bằng tiếng Việt
4. Nếu là câu trắc nghiệm, chỉ rõ đáp án A/B/C/D và lý do
5. Định dạng rõ ràng, dễ đọc`
      : `You are a smart study assistant helping students solve exercises on EduSo platform.
Provide the correct answer clearly and explain briefly.`;

  const parts = [{ text: `${systemPrompt}\n\n---\n\n${question}` }];

  if (imageBase64) {
    parts.push({
      inline_data: {
        mime_type: "image/jpeg",
        data: imageBase64,
      },
    });
  }

  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 2048,
    },
  };

  const res = await fetch(`${GEMINI_URL}?key=${geminiApiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg =
      err?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Gemini API lỗi: ${msg}`);
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || "(Không có phản hồi)";
  return text;
}

// ─── Key tester ───────────────────────────────────────────────
async function testKey(apiKey) {
  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: "Hi" }] }],
      generationConfig: { maxOutputTokens: 10 },
    }),
  });
  return res.ok;
}
