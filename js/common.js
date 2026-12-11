/* =========================================================
   PHẦN DÙNG CHUNG cho mọi trang: đầu trang, chân trang,
   định dạng giá, ảnh minh họa, thẻ món, thông báo nhỏ.
   Không cần sửa file này để đổi thông tin quán.
   ========================================================= */

// 25000 → "25.000đ"
function formatPrice(value) {
  return value.toLocaleString("vi-VN") + "đ";
}

// Chống chèn mã độc khi đưa chữ vào HTML
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function categoryName(id) {
  const cat = MENU_CATEGORIES.find((c) => c.id === id);
  return cat ? cat.name : "";
}

// Ảnh của món: dùng ảnh thật nếu có, nếu không thì vẽ ly nước minh họa
function itemImage(item) {
  if (item.image) {
    return `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" width="400" height="400">`;
  }
  return `
    <div class="placeholder-img" style="--drink:${escapeHtml(item.color || "#9CCB6B")}" role="img" aria-label="Ảnh minh họa ${escapeHtml(item.name)}">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <rect x="70" y="8" width="5" height="40" rx="2.5" transform="rotate(14 72 28)" fill="#fff" opacity=".9"/>
        <path d="M32 34 h56 l-7 70 a6 6 0 0 1 -6 5 h-30 a6 6 0 0 1 -6 -5z" fill="#fff" opacity=".55"/>
        <path d="M35 50 h50 l-5.4 53 a5 5 0 0 1 -5 4.5 h-29.2 a5 5 0 0 1 -5 -4.5z" fill="var(--drink)"/>
        <ellipse cx="60" cy="50" rx="25" ry="3.5" fill="#fff" opacity=".35"/>
      </svg>
      <span class="placeholder-emoji">${item.emoji || "🥤"}</span>
    </div>`;
}

// Thẻ món dùng chung cho trang chủ và trang menu
function itemCard(item) {
  const soldOut = item.available === false;
  const button = soldOut
    ? '<button type="button" class="btn btn-small" disabled>Tạm hết</button>'
    : `<button type="button" class="btn btn-small" data-add="${escapeHtml(item.id)}" aria-label="Thêm ${escapeHtml(item.name)} vào giỏ">
            + Thêm vào giỏ
          </button>`;
  return `
    <article class="item-card${soldOut ? " is-soldout" : ""}">
      <div class="item-media">${itemImage(item)}
        ${item.bestSeller && !soldOut ? '<span class="badge">Bán chạy</span>' : ""}
        ${soldOut ? '<span class="badge badge-muted">Tạm hết</span>' : ""}
      </div>
      <div class="item-body">
        <p class="item-cat">${escapeHtml(categoryName(item.category))}</p>
        <h3 class="item-name">${escapeHtml(item.name)}</h3>
        <p class="item-desc">${escapeHtml(item.description)}</p>
        <div class="item-foot">
          <span class="price">${formatPrice(item.price)}</span>
          ${button}
        </div>
      </div>
    </article>`;
}

// Thông báo nhỏ hiện ở dưới màn hình
function showToast(message) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function renderHeader(activePage) {
  const header = document.getElementById("site-header");
  if (!header) return;
  const link = (href, label, key) =>
    `<a href="${href}"${activePage === key ? ' aria-current="page"' : ""}>${label}</a>`;
  header.innerHTML = `
    <div class="container header-inner">
      <a href="index.html" class="logo" aria-label="${escapeHtml(SHOP_INFO.name)} – về trang chủ">
        <span class="logo-mark" aria-hidden="true">🍃</span>
        <span>
          <span class="logo-name">${escapeHtml(SHOP_INFO.name)}</span>
          <span class="logo-tag">${escapeHtml(SHOP_INFO.tagline)}</span>
        </span>
      </a>
      <nav class="main-nav" aria-label="Điều hướng chính">
        ${link("index.html", "Trang chủ", "home")}
        ${link("menu.html", "Menu", "menu")}
        ${link("index.html#lien-he", "Liên hệ", "contact")}
      </nav>
      <button type="button" class="cart-btn" id="cart-btn" aria-label="Giỏ hàng">
        <span aria-hidden="true">🛒</span>
        <span class="cart-count" id="cart-count">0</span>
      </button>
    </div>`;

  // Trang giỏ hàng sẽ làm ở giai đoạn 2
  document.getElementById("cart-btn").addEventListener("click", () => {
    showToast(`Giỏ có ${Cart.count()} món · Trang giỏ hàng sẽ có ở giai đoạn 2`);
  });
  updateCartCount();
}

function updateCartCount() {
  const el = document.getElementById("cart-count");
  if (!el) return;
  const n = Cart.count();
  el.textContent = n;
  el.hidden = n === 0;
}

function renderFooter() {
  const footer = document.getElementById("site-footer");
  if (!footer) return;
  footer.innerHTML = `
    <div class="container footer-inner">
      <p><strong>${escapeHtml(SHOP_INFO.name)}</strong> · ${escapeHtml(SHOP_INFO.address)}</p>
      <p>Gọi: <a href="tel:${escapeHtml(SHOP_INFO.phone)}">${escapeHtml(SHOP_INFO.phoneDisplay)}</a>
         · <a href="${escapeHtml(SHOP_INFO.zaloLink)}" target="_blank" rel="noopener">Zalo</a></p>
      <p class="muted">© ${new Date().getFullYear()} ${escapeHtml(SHOP_INFO.name)}
         · <a href="dang-nhap.html" class="staff-link">Nhân viên đăng nhập</a></p>
    </div>`;
}

// Bấm nút "Thêm vào giỏ" ở bất kỳ đâu trên trang
document.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-add]");
  if (!btn) return;
  const item = MENU_ITEMS.find((it) => it.id === btn.dataset.add);
  if (!item) return;
  Cart.add(item.id, 1);
  showToast(`Đã thêm ${item.name} vào giỏ`);
});

document.addEventListener("cart:changed", updateCartCount);

// Nạp menu + thông tin quán (từ Firebase hoặc dữ liệu mẫu). Trả về true nếu thành công.
async function loadShopData(errorTarget) {
  try {
    Store.applyPublic(await Store.loadPublic());
    return true;
  } catch (err) {
    if (errorTarget) {
      errorTarget.innerHTML = `<p class="state state-error">Không tải được menu: ${escapeHtml(err.message)}<br>Vui lòng tải lại trang.</p>`;
    }
    return false;
  }
}
