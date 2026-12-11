/* Trang menu: tìm kiếm, lọc danh mục, hiển thị món */
(async function () {
  const listEl = document.getElementById("menu-list");
  const filtersEl = document.getElementById("menu-filters");
  const searchEl = document.getElementById("menu-search");
  const resultEl = document.getElementById("menu-result");

  if (!(await loadShopData(listEl))) return;

  renderHeader("menu");
  renderFooter();
  document.title = `Menu – ${SHOP_INFO.name}`;

  // Đọc danh mục từ địa chỉ, ví dụ menu.html?danh-muc=sinh-to
  const params = new URLSearchParams(location.search);
  let activeCat = params.get("danh-muc") || "all";
  if (activeCat !== "all" && !MENU_CATEGORIES.some((c) => c.id === activeCat)) activeCat = "all";

  // Bỏ dấu tiếng Việt để tìm "sinh to" cũng ra "sinh tố"
  const normalize = (s) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

  function renderFilters() {
    const cats = [{ id: "all", name: "Tất cả" }, ...MENU_CATEGORIES];
    filtersEl.innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === activeCat}">${escapeHtml(c.name)}</button>`
      )
      .join("");
  }

  function render() {
    const q = normalize(searchEl.value.trim());
    const items = MENU_ITEMS.filter((it) => {
      const inCat = activeCat === "all" || it.category === activeCat;
      const text = normalize(it.name + " " + it.description + " " + it.ingredients.join(" "));
      return inCat && (!q || text.includes(q));
    });

    resultEl.textContent = `${items.length} món`;

    if (items.length === 0) {
      listEl.innerHTML = `
        <div class="state">
          <p>Không tìm thấy món phù hợp${q ? ` với “${escapeHtml(searchEl.value.trim())}”` : ""}.</p>
          <button type="button" class="btn btn-ghost" id="reset-filter">Xem tất cả món</button>
        </div>`;
      document.getElementById("reset-filter").addEventListener("click", () => {
        searchEl.value = "";
        activeCat = "all";
        renderFilters();
        render();
      });
      return;
    }

    // Nhóm theo danh mục khi xem "Tất cả" và không tìm kiếm
    if (activeCat === "all" && !q) {
      listEl.innerHTML = MENU_CATEGORIES.map((cat) => {
        const group = items.filter((it) => it.category === cat.id);
        if (!group.length) return "";
        return `
          <section class="menu-group" aria-labelledby="cat-${cat.id}">
            <h2 class="group-title" id="cat-${cat.id}">${escapeHtml(cat.name)}</h2>
            <div class="grid">${group.map(itemCard).join("")}</div>
          </section>`;
      }).join("");
    } else {
      listEl.innerHTML = `<div class="grid">${items.map(itemCard).join("")}</div>`;
    }
  }

  filtersEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    activeCat = btn.dataset.cat;
    renderFilters();
    render();
  });
  searchEl.addEventListener("input", render);

  renderFilters();
  render();
})();
