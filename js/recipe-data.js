/* =========================================================
   CÔNG THỨC MẪU — định lượng cho 1 ly 500ml (gồm đá tùy món)
   ---------------------------------------------------------
   Dùng ở trang Quản lý → Công thức → nút "Thêm công thức mẫu".
   • Món đã có trong menu (khớp theo id hoặc tên) → chỉ thêm công thức
     nếu món đó CHƯA có công thức (không ghi đè công thức đã sửa).
   • Món chưa có trong menu → tự tạo món mới với giá mẫu bên dưới,
     sau đó chủ quán sửa giá cho đúng ở tab "Menu & ảnh".

   Mỗi dòng:
     id, name, category, price, emoji, color : thông tin món (khi phải tạo mới)
     aliases     : các tên khác của món, để nhận ra món đã có trong menu
     ingredients : [tên nguyên liệu, định lượng]
     steps       : các bước làm, mỗi bước một dòng
   ========================================================= */

const RECIPE_STEPS = {
  juice: (fruit) =>
    `Ép ${fruit} lấy nước, đong đúng định lượng\nCho các thành phần thêm vào, khuấy đều\nCho đá vào ly 500ml rồi rót nước ép`,
  mix: "Ép riêng từng loại, đong đúng định lượng\nCho tất cả vào bình lắc cùng syrup (nếu có), khuấy hoặc lắc đều\nCho đá vào ly 500ml rồi rót ra",
  smoothie:
    "Cân phần thịt quả bằng gram để độ đặc đồng nhất\nCho sữa tươi, sữa đặc, cốt quả và đá vào máy xay\nXay mịn rồi rót ra ly 500ml",
  mixWater: "Pha các thành phần với nước, khuấy tan đều\nCho đá vào ly 500ml rồi rót ra",
};

const RECIPE_PRESETS = [
  /* ---------- 1. Nước ép nguyên chất và pha chế ---------- */
  { id: "nuoc-cam", name: "Nước cam", aliases: ["Cam ép", "Nước ép cam"], category: "nuoc-ep", price: 25000, emoji: "🍊", color: "#F7A440",
    ingredients: [["Nước ép cam", "200ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.juice("cam") },
  { id: "nuoc-ep-dua-hau", name: "Nước ép dưa hấu", aliases: ["Dưa hấu ép"], category: "nuoc-ep", price: 25000, emoji: "🍉", color: "#EF6461",
    ingredients: [["Nước ép dưa hấu", "250ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.juice("dưa hấu") },
  { id: "nuoc-ep-oi", name: "Nước ép ổi", aliases: ["Ổi ép"], category: "nuoc-ep", price: 28000, emoji: "🍏", color: "#9CCB6B",
    ingredients: [["Nước ép ổi", "200ml"], ["Nước lọc", "50ml"], ["Syrup", "15ml"]], steps: RECIPE_STEPS.juice("ổi") },
  { id: "nuoc-ep-thom", name: "Nước ép thơm", aliases: ["Thơm ép", "Nước ép dứa"], category: "nuoc-ep", price: 25000, emoji: "🍍", color: "#F5C842",
    ingredients: [["Nước ép thơm", "200ml"], ["Nước lọc", "30ml"], ["Syrup", "15ml"]], steps: RECIPE_STEPS.juice("thơm") },
  { id: "nuoc-ep-tao", name: "Nước ép táo", aliases: ["Táo ép"], category: "nuoc-ep", price: 30000, emoji: "🍎", color: "#B5D86A",
    ingredients: [["Nước ép táo", "200ml"], ["Nước lọc", "30ml"]], steps: RECIPE_STEPS.juice("táo") },
  { id: "nuoc-ep-ca-rot", name: "Nước ép cà rốt", aliases: ["Cà rốt ép"], category: "nuoc-ep", price: 25000, emoji: "🥕", color: "#F28C38",
    ingredients: [["Nước ép cà rốt", "180ml"], ["Nước ép cam", "50ml"]], steps: RECIPE_STEPS.juice("cà rốt") },
  { id: "nuoc-ep-coc", name: "Nước ép cóc", aliases: ["Cóc ép"], category: "nuoc-ep", price: 25000, emoji: "🍏", color: "#C3D96B",
    ingredients: [["Nước ép cóc", "180ml"], ["Nước lọc", "50ml"], ["Syrup", "20ml"]], steps: RECIPE_STEPS.juice("cóc") },
  { id: "nuoc-ep-ca-chua", name: "Nước ép cà chua", aliases: ["Cà chua ép"], category: "nuoc-ep", price: 25000, emoji: "🍅", color: "#E8573F",
    ingredients: [["Nước ép cà chua", "200ml"], ["Syrup", "15ml"]], steps: RECIPE_STEPS.juice("cà chua") },
  { id: "nuoc-ep-dua-luoi", name: "Nước ép dưa lưới", aliases: ["Dưa lưới ép"], category: "nuoc-ep", price: 30000, emoji: "🍈", color: "#F2B880",
    ingredients: [["Nước ép dưa lưới", "220ml"], ["Nước lọc", "30ml"]], steps: RECIPE_STEPS.juice("dưa lưới") },
  { id: "nuoc-ep-luu", name: "Nước ép lựu", aliases: ["Lựu ép"], category: "nuoc-ep", price: 35000, emoji: "🍒", color: "#C73E4F",
    ingredients: [["Nước ép lựu", "200ml"], ["Nước lọc", "30ml"]], steps: RECIPE_STEPS.juice("lựu") },

  /* ---------- 2. Nước ép mix ---------- */
  { id: "mix-cam-ca-rot", name: "Cam + cà rốt", aliases: ["Cam cà rốt"], category: "nuoc-ep-mix", price: 30000, emoji: "🥕", color: "#F49A3C",
    ingredients: [["Nước ép cam", "120ml"], ["Nước ép cà rốt", "100ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-cam-thom", name: "Cam + thơm", aliases: ["Cam thơm"], category: "nuoc-ep-mix", price: 30000, emoji: "🍍", color: "#F6B93B",
    ingredients: [["Nước ép cam", "120ml"], ["Nước ép thơm", "100ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-oi-thom", name: "Ổi + thơm", aliases: ["Ổi thơm"], category: "nuoc-ep-mix", price: 30000, emoji: "🍏", color: "#BFD660",
    ingredients: [["Nước ép ổi", "120ml"], ["Nước ép thơm", "100ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-dua-hau-thom", name: "Dưa hấu + thơm", aliases: ["Dưa hấu thơm"], category: "nuoc-ep-mix", price: 30000, emoji: "🍉", color: "#F07B5A",
    ingredients: [["Nước ép dưa hấu", "150ml"], ["Nước ép thơm", "80ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-tao-ca-rot", name: "Táo + cà rốt", aliases: ["Táo cà rốt"], category: "nuoc-ep-mix", price: 32000, emoji: "🍎", color: "#E9A84C",
    ingredients: [["Nước ép táo", "120ml"], ["Nước ép cà rốt", "100ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-tao-can-tay", name: "Táo + cần tây", aliases: ["Táo cần tây"], category: "nuoc-ep-mix", price: 32000, emoji: "🥬", color: "#8CC46A",
    ingredients: [["Nước ép táo", "150ml"], ["Nước ép cần tây", "50ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-thom-chanh-day", name: "Thơm + chanh dây", aliases: ["Thơm chanh dây"], category: "nuoc-ep-mix", price: 30000, emoji: "🍍", color: "#F2C14E",
    ingredients: [["Nước ép thơm", "150ml"], ["Cốt chanh dây", "40ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-cam-chanh-day", name: "Cam + chanh dây", aliases: ["Cam chanh dây"], category: "nuoc-ep-mix", price: 30000, emoji: "🍊", color: "#F5A93A",
    ingredients: [["Nước ép cam", "150ml"], ["Cốt chanh dây", "40ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-oi-coc", name: "Ổi + cóc", aliases: ["Ổi cóc"], category: "nuoc-ep-mix", price: 30000, emoji: "🍏", color: "#AFCF5E",
    ingredients: [["Nước ép ổi", "120ml"], ["Nước ép cóc", "100ml"], ["Syrup", "15ml"]], steps: RECIPE_STEPS.mix },
  { id: "mix-ca-rot-cu-den", name: "Cà rốt + củ dền", aliases: ["Cà rốt củ dền"], category: "nuoc-ep-mix", price: 32000, emoji: "🥕", color: "#B8405E",
    ingredients: [["Nước ép cà rốt", "130ml"], ["Nước ép củ dền", "80ml"]], steps: RECIPE_STEPS.mix },

  /* ---------- 3. Sinh tố ---------- */
  { id: "sinh-to-bo", name: "Sinh tố bơ", category: "sinh-to", price: 35000, emoji: "🥑", color: "#8DBF5A",
    ingredients: [["Sữa tươi", "100ml"], ["Sữa đặc", "30ml"], ["Cốt bơ", "vừa đủ (cân theo gram)"]], steps: RECIPE_STEPS.smoothie },
  { id: "sinh-to-xoai", name: "Sinh tố xoài", category: "sinh-to", price: 32000, emoji: "🥭", color: "#F9B233",
    ingredients: [["Sữa tươi", "100ml"], ["Sữa đặc", "25ml"], ["Cốt xoài", "vừa đủ (cân theo gram)"]], steps: RECIPE_STEPS.smoothie },
  { id: "sinh-to-dau", name: "Sinh tố dâu", category: "sinh-to", price: 35000, emoji: "🍓", color: "#E8697D",
    ingredients: [["Sữa tươi", "100ml"], ["Sữa đặc", "25ml"], ["Cốt dâu", "vừa đủ (cân theo gram)"]], steps: RECIPE_STEPS.smoothie },
  { id: "sinh-to-chuoi", name: "Sinh tố chuối", category: "sinh-to", price: 30000, emoji: "🍌", color: "#F3D35B",
    ingredients: [["Sữa tươi", "120ml"], ["Sữa đặc", "25ml"], ["Cốt chuối", "vừa đủ (cân theo gram)"]], steps: RECIPE_STEPS.smoothie },
  { id: "sinh-to-mang-cau", name: "Sinh tố mãng cầu", category: "sinh-to", price: 35000, emoji: "🍈", color: "#A9C97A",
    ingredients: [["Sữa tươi", "100ml"], ["Sữa đặc", "30ml"], ["Cốt mãng cầu", "vừa đủ (cân theo gram)"]], steps: RECIPE_STEPS.smoothie },
  { id: "sinh-to-thanh-long", name: "Sinh tố thanh long", category: "sinh-to", price: 32000, emoji: "🐉", color: "#D94F8A",
    ingredients: [["Sữa tươi", "100ml"], ["Sữa đặc", "25ml"], ["Cốt thanh long", "vừa đủ (cân theo gram)"]], steps: RECIPE_STEPS.smoothie },

  /* ---------- 4. Detox và đồ uống đặc biệt ---------- */
  { id: "green-detox", name: "Green Detox", category: "detox", price: 35000, emoji: "🥬", color: "#6FB35C",
    ingredients: [["Nước ép táo", "120ml"], ["Nước ép dưa leo", "80ml"], ["Nước ép cần tây", "40ml"]], steps: RECIPE_STEPS.mix },
  { id: "thom-bac-ha", name: "Thơm bạc hà", category: "detox", price: 30000, emoji: "🌿", color: "#C9D65A",
    ingredients: [["Nước ép thơm", "180ml"], ["Nước lọc", "40ml"], ["Syrup", "10ml"]], steps: RECIPE_STEPS.mix },
  { id: "chanh-day-mat-ong", name: "Chanh dây mật ong", category: "detox", price: 28000, emoji: "🍯", color: "#E9B949",
    ingredients: [["Cốt chanh dây", "50ml"], ["Nước lọc", "200ml"], ["Mật ong", "25ml"]], steps: RECIPE_STEPS.mixWater },
  { id: "tac-mat-ong", name: "Tắc mật ong", category: "detox", price: 25000, emoji: "🍋", color: "#F0C33C",
    ingredients: [["Cốt tắc", "40ml"], ["Nước lọc", "200ml"], ["Mật ong", "30ml"]], steps: RECIPE_STEPS.mixWater },
  { id: "chanh-gung-mat-ong", name: "Chanh gừng mật ong", category: "detox", price: 28000, emoji: "🫚", color: "#E3C065",
    ingredients: [["Cốt chanh", "30ml"], ["Nước lọc", "200ml"], ["Mật ong", "25ml"], ["Nước gừng", "10ml"]], steps: RECIPE_STEPS.mixWater },
  { id: "nuoc-mia-tac", name: "Nước mía tắc", category: "detox", price: 20000, emoji: "🎋", color: "#C8D88A",
    ingredients: [["Nước mía", "300ml"], ["Cốt tắc", "30ml"]], steps: "Cho cốt tắc vào nước mía, khuấy đều\nCho đá vào ly 500ml rồi rót ra" },
];
