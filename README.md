# ✦ EduSo AI Solver – Firefox Extension

Tự động giải bài tập trên **eduso.vn** và **practise.eduso.vn** bằng **Gemini 2.0 Flash AI**.  
Hỗ trợ cả **máy tính** và **điện thoại (Firefox for Android)**.

---

## 🚀 Cách cài đặt

### Cách 1: Cài vĩnh viễn qua Mozilla Add-ons (AMO)
1. Upload file `.xpi` lên [addons.mozilla.org](https://addons.mozilla.org/developers/)
2. Sau khi được duyệt, người dùng cài bình thường qua Firefox

### Cách 2: Cài tạm thời để test (Desktop)
1. Mở Firefox → Nhập `about:debugging` vào thanh địa chỉ
2. Chọn **"This Firefox"** → **"Load Temporary Add-on"**
3. Chọn file `manifest.json` trong thư mục extension
4. Extension sẽ hoạt động cho đến khi tắt Firefox

### Cách 3: Cài trên Firefox Android
1. Dùng **Firefox Nightly** hoặc **Firefox Beta** trên Android
2. Vào `about:config` → tìm `xpinstall.signatures.required` → set = `false`
3. Hoặc dùng **Firefox for Android** có hỗ trợ AMO collection

---

## ⚙️ Cách lấy Gemini API Key (MIỄN PHÍ)

1. Truy cập [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Đăng nhập Google → Nhấn **"Create API key"**
3. Copy API key
4. Dán vào phần **Cài đặt** trong extension

---

## 📱 Cách sử dụng

1. Truy cập **eduso.vn** hoặc **practise.eduso.vn**
2. Nhấn nút **✦** màu tím ở góc phải màn hình
3. Extension tự động nhận câu hỏi từ trang
4. Nhấn **"✦ Giải bài"** → nhận đáp án từ Gemini AI
5. Hoặc bôi chọn câu hỏi bất kỳ rồi nhấn "Quét trang"

**Phím tắt:** `Ctrl + Shift + E` để mở/đóng nhanh

---

## 📦 Tạo file .xpi để upload lên Mozilla

```bash
cd eduso-ai-solver
zip -r ../eduso-ai-solver.xpi . -x "*.DS_Store" "*.git*"
```

---

## 🔒 Bảo mật

- API Key được lưu cục bộ trong `browser.storage.local` của Firefox
- Không gửi dữ liệu về server nào ngoài Google Gemini API
- Chỉ hoạt động trên domain `*.eduso.vn`
