/* =========================================================
   CẤU HÌNH FIREBASE
   ---------------------------------------------------------
   • Để TRỐNG apiKey  → web chạy "CHẾ ĐỘ THỬ": dữ liệu chỉ lưu
     trên trình duyệt của máy đang dùng (để tập và xem thử).
   • Dán cấu hình Firebase thật vào đây → web lưu dữ liệu online,
     nhân viên và chủ quán dùng chung trên mọi máy.

   Lấy cấu hình: Firebase Console → ⚙️ Project settings → General
   → Your apps → Web app → "SDK setup and configuration" → Config.

   Đây KHÔNG phải mật khẩu: Firebase thiết kế để cấu hình này nằm
   công khai trong web. Bảo mật nằm ở file firestore.rules.
   ========================================================= */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCZeZFWSpqJdp-OFfcPGMg-Wv4BmWR8lbQ",
  authDomain: "xanh-mat-fruits.firebaseapp.com",
  projectId: "xanh-mat-fruits",
  storageBucket: "xanh-mat-fruits.firebasestorage.app",
  messagingSenderId: "142734628488",
  appId: "1:142734628488:web:f7b0e00ad1368da8acf13d",
};
