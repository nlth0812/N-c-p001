/* Phần dùng chung cho các trang nội bộ (bán hàng, admin) */

function renderTopbar(me, page) {
  const bar = document.getElementById("topbar");
  const links = [];
  if (page !== "pos") links.push('<a href="nhan-vien.html">🧾 Bán hàng</a>');
  if (me.role === "admin" && page !== "admin") links.push('<a href="admin.html">📊 Quản lý</a>');
  links.push('<a href="index.html" target="_blank" rel="noopener">Xem web</a>');
  bar.innerHTML = `
    <div class="container topbar-inner">
      <div class="topbar-title">${escapeHtml(SHOP_INFO.name)} · ${page === "admin" ? "Quản lý" : "Bán hàng"}
        <small>${escapeHtml(me.name)} (${me.role === "admin" ? "Chủ quán" : "Nhân viên"})</small>
      </div>
      ${links.join("")}
      <button type="button" class="linklike" id="btn-logout">Đăng xuất</button>
    </div>`;
  document.getElementById("btn-logout").addEventListener("click", async () => {
    await Store.logout();
    location.replace("dang-nhap.html");
  });

  if (Store.isDemo) {
    const note = document.createElement("div");
    note.className = "demo-banner";
    note.innerHTML =
      '<div class="container">⚠️ <strong>Chế độ thử:</strong> dữ liệu chỉ lưu trên trình duyệt của máy này. Cài Firebase (xem README) để nhân viên và chủ quán dùng chung.</div>';
    bar.after(note);
  }
}

// Nút cần bấm 2 lần để xác nhận (thay cho hộp confirm)
function confirmClick(button, label, action) {
  if (button.dataset.armed === "1") {
    button.dataset.armed = "";
    action();
    return;
  }
  const original = button.textContent;
  button.dataset.armed = "1";
  button.textContent = label;
  setTimeout(() => {
    if (button.isConnected && button.dataset.armed === "1") {
      button.dataset.armed = "";
      button.textContent = original;
    }
  }, 3000);
}

function formatTime(ms) {
  const d = new Date(ms);
  return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

function orderSummary(order) {
  return order.items.map((l) => `${l.qty}× ${l.name}`).join(", ");
}
