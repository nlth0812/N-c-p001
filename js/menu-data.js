/* =========================================================
   DỮ LIỆU MENU — chủ quán chỉ cần sửa file này để đổi món, giá, ảnh
   ---------------------------------------------------------
   ⚠️ Giá bên dưới là GIÁ MẪU. Hãy thay bằng giá thật.

   Mỗi món là một khối { ... }. Ý nghĩa từng dòng:
     id          : mã món, viết thường không dấu, KHÔNG được trùng nhau
     name        : tên món
     category    : một trong các mã danh mục ở MENU_CATEGORIES bên dưới
     price       : giá (VNĐ), chỉ ghi số, không có dấu chấm. Ví dụ 25000
     description : mô tả ngắn hiện trên thẻ món
     ingredients : danh sách thành phần
     image       : đường dẫn ảnh, ví dụ "images/nuoc-cam.jpg".
                   Để trống "" thì web tự vẽ ảnh minh họa.
     color       : màu của ảnh minh họa (chỉ dùng khi chưa có ảnh)
     emoji       : biểu tượng trái cây trên ảnh minh họa
     bestSeller  : true = hiện ở mục "Bán chạy" trên trang chủ
   ========================================================= */

const MENU_CATEGORIES = [
  { id: "nuoc-ep", name: "Nước ép" },
  { id: "nuoc-ep-mix", name: "Nước ép mix" },
  { id: "sinh-to", name: "Sinh tố" },
  { id: "detox", name: "Detox & đặc biệt" },
  { id: "mon-khac", name: "Món khác" },
];

const MENU_ITEMS = [
  {
    id: "nuoc-cam",
    name: "Nước cam",
    category: "nuoc-ep",
    price: 25000,
    description: "Cam sành vắt tươi, chua ngọt tự nhiên, nhiều vitamin C.",
    ingredients: ["Cam sành", "Đá viên", "Đường (tùy chọn)"],
    image: "",
    color: "#F7A440",
    emoji: "🍊",
    bestSeller: true,
  },
  {
    id: "nuoc-ep-dua-hau",
    name: "Nước ép dưa hấu",
    category: "nuoc-ep",
    price: 25000,
    description: "Dưa hấu đỏ ngọt mát, giải nhiệt ngày nắng.",
    ingredients: ["Dưa hấu", "Đá viên"],
    image: "",
    color: "#EF6461",
    emoji: "🍉",
    bestSeller: true,
  },
  {
    id: "nuoc-ep-oi",
    name: "Nước ép ổi",
    category: "nuoc-ep",
    price: 28000,
    description: "Ổi xanh giòn ép mịn, thơm nhẹ, ít ngọt.",
    ingredients: ["Ổi", "Chút muối", "Đá viên"],
    image: "",
    color: "#9CCB6B",
    emoji: "🍏",
    bestSeller: false,
  },
  {
    id: "nuoc-ep-thom",
    name: "Nước ép thơm",
    category: "nuoc-ep",
    price: 25000,
    description: "Thơm (dứa) chín vàng, vị chua ngọt sảng khoái.",
    ingredients: ["Thơm", "Đá viên"],
    image: "",
    color: "#F5C842",
    emoji: "🍍",
    bestSeller: false,
  },
  {
    id: "nuoc-ep-ca-rot",
    name: "Nước ép cà rốt",
    category: "nuoc-ep",
    price: 25000,
    description: "Cà rốt Đà Lạt ép nguyên chất, tốt cho mắt và da.",
    ingredients: ["Cà rốt", "Đá viên"],
    image: "",
    color: "#F28C38",
    emoji: "🥕",
    bestSeller: false,
  },
  {
    id: "nuoc-ep-tao",
    name: "Nước ép táo",
    category: "nuoc-ep",
    price: 30000,
    description: "Táo xanh ép lạnh, giòn thơm, thanh vị.",
    ingredients: ["Táo xanh", "Đá viên"],
    image: "",
    color: "#B5D86A",
    emoji: "🍎",
    bestSeller: false,
  },
  {
    id: "sinh-to-bo",
    name: "Sinh tố bơ",
    category: "sinh-to",
    price: 35000,
    description: "Bơ sáp béo mịn xay cùng sữa đặc, đậm đà.",
    ingredients: ["Bơ sáp", "Sữa đặc", "Sữa tươi", "Đá viên"],
    image: "",
    color: "#8DBF5A",
    emoji: "🥑",
    bestSeller: true,
  },
  {
    id: "sinh-to-xoai",
    name: "Sinh tố xoài",
    category: "sinh-to",
    price: 32000,
    description: "Xoài cát chín xay mịn, ngọt thơm, sánh mượt.",
    ingredients: ["Xoài cát", "Sữa chua", "Đá viên"],
    image: "",
    color: "#F9B233",
    emoji: "🥭",
    bestSeller: true,
  },
  {
    id: "detox-xanh",
    name: "Detox cần tây táo",
    category: "detox",
    price: 35000,
    description: "Cần tây, táo xanh và chanh, nhẹ bụng, thanh lọc.",
    ingredients: ["Cần tây", "Táo xanh", "Chanh", "Gừng"],
    image: "",
    color: "#6FB35C",
    emoji: "🥬",
    bestSeller: false,
  },
  {
    id: "detox-dua-leo-chanh",
    name: "Detox dưa leo chanh",
    category: "detox",
    price: 30000,
    description: "Dưa leo, chanh và lá bạc hà, mát và dễ uống.",
    ingredients: ["Dưa leo", "Chanh", "Bạc hà"],
    image: "",
    color: "#A6D78F",
    emoji: "🥒",
    bestSeller: false,
  },
  {
    id: "sua-chua-trai-cay",
    name: "Sữa chua trái cây",
    category: "mon-khac",
    price: 30000,
    description: "Sữa chua nhà làm cùng trái cây tươi cắt hạt lựu.",
    ingredients: ["Sữa chua", "Xoài", "Dưa hấu", "Kiwi"],
    image: "",
    color: "#F4B6A6",
    emoji: "🍓",
    bestSeller: false,
  },
  {
    id: "nuoc-dua-tuoi",
    name: "Nước dừa tươi",
    category: "mon-khac",
    price: 25000,
    description: "Dừa xiêm Bến Tre, uống nguyên trái.",
    ingredients: ["Dừa xiêm"],
    image: "",
    color: "#D9C9A3",
    emoji: "🥥",
    bestSeller: false,
  },
];
