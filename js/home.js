/* Trang chủ: điền thông tin quán và món bán chạy */
(async function () {
  const bestEl = document.getElementById("best-sellers");
  if (!(await loadShopData(bestEl))) return;

  renderHeader("home");
  renderFooter();

  document.title = `${SHOP_INFO.name} – ${SHOP_INFO.tagline}`;
  document.getElementById("hero-title").textContent = SHOP_INFO.name;
  document.getElementById("hero-slogan").textContent = SHOP_INFO.slogan;
  document.getElementById("about-text").textContent = SHOP_INFO.about;

  // Món bán chạy
  const best = MENU_ITEMS.filter((it) => it.bestSeller);
  bestEl.innerHTML = best.length
    ? best.map(itemCard).join("")
    : '<p class="state">Chưa có món bán chạy.</p>';

  // Thông tin liên hệ
  document.getElementById("info-address").textContent = SHOP_INFO.address;
  document.getElementById("info-map").href = SHOP_INFO.mapLink;
  document.getElementById("info-hours").innerHTML = SHOP_INFO.openingHours
    .map((h) => `<li><span>${escapeHtml(h.days)}</span><strong>${escapeHtml(h.time)}</strong></li>`)
    .join("");
  const phoneLink = document.getElementById("info-phone");
  phoneLink.href = "tel:" + SHOP_INFO.phone;
  phoneLink.textContent = SHOP_INFO.phoneDisplay;
  document.getElementById("btn-call").href = "tel:" + SHOP_INFO.phone;
  document.getElementById("btn-zalo").href = SHOP_INFO.zaloLink;
})();
