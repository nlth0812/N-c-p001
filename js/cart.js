/* =========================================================
   GIỎ HÀNG — lưu trong trình duyệt (localStorage)
   Không cần sửa file này.
   Mỗi phần tử trong giỏ: { id: "nuoc-cam", qty: 2 }
   ========================================================= */
const Cart = (function () {
  const KEY = "quan-nuoc-ep-cart";

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      const items = raw ? JSON.parse(raw) : [];
      return Array.isArray(items) ? items : [];
    } catch (e) {
      return []; // trình duyệt chặn lưu trữ hoặc dữ liệu hỏng → coi như giỏ trống
    }
  }

  function write(items) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch (e) {
      /* không lưu được thì bỏ qua, web vẫn chạy */
    }
    document.dispatchEvent(new CustomEvent("cart:changed"));
  }

  function add(id, qty) {
    const amount = Math.max(1, parseInt(qty, 10) || 1);
    const items = read();
    const found = items.find((it) => it.id === id);
    if (found) found.qty += amount;
    else items.push({ id: id, qty: amount });
    write(items);
  }

  function count() {
    return read().reduce((sum, it) => sum + it.qty, 0);
  }

  return { read: read, write: write, add: add, count: count };
})();
