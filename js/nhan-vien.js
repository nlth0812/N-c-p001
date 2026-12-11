/* Trang bán hàng: nhân viên bấm chọn món → lưu đơn → tính vào doanh thu */
(async function () {
  const me = await requireRole(["staff", "admin"]);
  if (!me) return;

  const tilesEl = document.getElementById("pos-tiles");
  const filtersEl = document.getElementById("pos-filters");
  const searchEl = document.getElementById("pos-search");
  const linesEl = document.getElementById("order-lines");
  const noteEl = document.getElementById("order-note");
  const saveBtn = document.getElementById("btn-save");

  if (!(await loadShopData(tilesEl))) return;
  renderTopbar(me, "pos");

  // Công thức pha chế: chỉ chủ quán tải và thấy (nhân viên không có quyền đọc)
  const isAdmin = me.role === "admin";
  let recipes = {};
  if (isAdmin) {
    try {
      recipes = await Store.getRecipes();
    } catch (err) {
      recipes = {}; // không tải được (VD: chưa cập nhật Rules) thì ẩn nút công thức
    }
  }

  const hasRecipe = (id) => {
    const r = recipes[id];
    return !!r && (!!(r.steps && r.steps.trim()) || (r.ingredients || []).some((x) => x.name && x.name.trim()));
  };

  /* ---------- Xem công thức (chỉ chủ quán) ---------- */
  const recipeDialog = document.getElementById("view-recipe");
  recipeDialog.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => recipeDialog.close()));

  function showRecipe(id) {
    const it = MENU_ITEMS.find((x) => x.id === id);
    const r = recipes[id];
    if (!it || !r) return;
    const ings = (r.ingredients || []).filter((x) => x.name && x.name.trim());
    const steps = (r.steps || "").split("\n").map((x) => x.trim()).filter(Boolean);
    document.getElementById("view-recipe-title").textContent = "Công thức: " + it.name;
    document.getElementById("view-recipe-body").innerHTML =
      (ings.length
        ? `<p style="margin:0 0 6px;font-weight:600">Nguyên liệu</p><ul class="recipe-ings">${ings
            .map((x) => `<li><span>${escapeHtml(x.name)}</span><strong>${escapeHtml(x.amount || "")}</strong></li>`)
            .join("")}</ul>`
        : "") +
      (steps.length
        ? `<p style="margin:16px 0 6px;font-weight:600">Cách làm</p><ol class="recipe-steps">${steps
            .map((x) => `<li>${escapeHtml(x)}</li>`)
            .join("")}</ol>`
        : "");
    recipeDialog.showModal();
  }

  let activeCat = "all";
  let order = []; // [{ id, qty }]

  const normalize = (s) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  const findItem = (id) => MENU_ITEMS.find((it) => it.id === id);
  const qtyOf = (id) => (order.find((l) => l.id === id) || { qty: 0 }).qty;

  /* ---------- Chọn món ---------- */
  function renderFilters() {
    const cats = [{ id: "all", name: "Tất cả" }, ...MENU_CATEGORIES];
    filtersEl.innerHTML = cats
      .map((c) => `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === activeCat}">${escapeHtml(c.name)}</button>`)
      .join("");
  }

  function renderTiles() {
    const q = normalize(searchEl.value.trim());
    const items = MENU_ITEMS.filter(
      (it) => (activeCat === "all" || it.category === activeCat) && (!q || normalize(it.name).includes(q))
    );
    if (!items.length) {
      tilesEl.innerHTML = '<p class="state">Không có món phù hợp.</p>';
      return;
    }
    tilesEl.innerHTML = items
      .map((it) => {
        const qty = qtyOf(it.id);
        const soldOut = it.available === false;
        // Nút 📖 nằm cạnh (không lồng trong) nút chọn món, chỉ hiện khi món có công thức
        const recipeBtn = hasRecipe(it.id)
          ? `<button type="button" class="tile-recipe" data-recipe="${escapeHtml(it.id)}" aria-label="Xem công thức ${escapeHtml(it.name)}">📖</button>`
          : "";
        return `
        <div class="tile-wrap">
        <button type="button" class="tile${qty ? " in-order" : ""}" data-pick="${escapeHtml(it.id)}" ${soldOut ? "disabled" : ""}
          aria-label="${escapeHtml(it.name)}, ${formatPrice(it.price)}${soldOut ? ", tạm hết" : ""}">
          <span class="tile-img">${itemImage(it)}</span>
          <span class="tile-name">${escapeHtml(it.name)}</span>
          <span class="tile-price">${soldOut ? "Tạm hết" : formatPrice(it.price)}</span>
          ${qty ? `<span class="tile-qty">${qty}</span>` : ""}
        </button>${recipeBtn}
        </div>`;
      })
      .join("");
  }

  /* ---------- Đơn hiện tại ---------- */
  function orderLines() {
    return order
      .map((l) => {
        const it = findItem(l.id);
        return it ? { id: it.id, name: it.name, price: it.price, qty: l.qty } : null;
      })
      .filter(Boolean);
  }

  function renderOrder() {
    const lines = orderLines();
    const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    linesEl.innerHTML = lines.length
      ? lines
          .map(
            (l) => `
        <li class="order-line">
          <div>
            <div class="name">${escapeHtml(l.name)}</div>
            <div class="sub">${formatPrice(l.price)} × ${l.qty} = <strong>${formatPrice(l.price * l.qty)}</strong></div>
          </div>
          <div class="qty">
            <button type="button" data-dec="${escapeHtml(l.id)}" aria-label="Bớt 1 ${escapeHtml(l.name)}">−</button>
            <output>${l.qty}</output>
            <button type="button" data-inc="${escapeHtml(l.id)}" aria-label="Thêm 1 ${escapeHtml(l.name)}">+</button>
          </div>
        </li>`
          )
          .join("")
      : '<li class="state" style="padding:16px 0">Chưa có món. Bấm vào món bên trái để thêm.</li>';
    document.getElementById("order-total").textContent = formatPrice(total);
    document.getElementById("bar-total").textContent = formatPrice(total);
    document.getElementById("bar-count").textContent = count + " món";
    saveBtn.disabled = lines.length === 0;
  }

  function changeQty(id, delta) {
    const line = order.find((l) => l.id === id);
    if (line) line.qty += delta;
    else if (delta > 0) order.push({ id: id, qty: delta });
    order = order.filter((l) => l.qty > 0);
    renderOrder();
    renderTiles();
  }

  /* ---------- Đơn hôm nay ---------- */
  async function renderToday() {
    const summaryEl = document.getElementById("today-summary");
    const body = document.getElementById("today-orders");
    try {
      const orders = await Store.getOrders([Store.dateKey()], true);
      const valid = orders.filter((o) => o.status !== "cancelled");
      const total = valid.reduce((s, o) => s + o.total, 0);
      summaryEl.textContent = `${valid.length} đơn · ${formatPrice(total)}`;
      body.innerHTML = orders.length
        ? orders
            .map(
              (o) => `
          <tr class="${o.status === "cancelled" ? "cancelled" : ""}">
            <td style="white-space:nowrap">${formatTime(o.createdAtMs)}</td>
            <td>${escapeHtml(orderSummary(o))}${o.note ? `<br><span class="muted">${escapeHtml(o.note)}</span>` : ""}${o.status === "cancelled" ? ' <span class="pill pill-grey">Đã hủy</span>' : ""}</td>
            <td class="num">${formatPrice(o.total)}</td>
          </tr>`
            )
            .join("")
        : '<tr><td class="muted">Chưa có đơn nào hôm nay.</td></tr>';
    } catch (err) {
      summaryEl.textContent = "Không tải được đơn: " + err.message;
    }
  }

  /* ---------- Sự kiện ---------- */
  filtersEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    activeCat = b.dataset.cat;
    renderFilters();
    renderTiles();
  });
  searchEl.addEventListener("input", renderTiles);
  tilesEl.addEventListener("click", (e) => {
    const rb = e.target.closest("[data-recipe]");
    if (rb) return showRecipe(rb.dataset.recipe);
    const b = e.target.closest("[data-pick]");
    if (b && !b.disabled) changeQty(b.dataset.pick, 1);
  });
  linesEl.addEventListener("click", (e) => {
    const inc = e.target.closest("[data-inc]");
    const dec = e.target.closest("[data-dec]");
    if (inc) changeQty(inc.dataset.inc, 1);
    if (dec) changeQty(dec.dataset.dec, -1);
  });
  document.getElementById("btn-clear").addEventListener("click", (e) => {
    if (!order.length) return;
    confirmClick(e.currentTarget, "Bấm lần nữa", () => {
      order = [];
      noteEl.value = "";
      renderOrder();
      renderTiles();
    });
  });
  saveBtn.addEventListener("click", async () => {
    const lines = orderLines();
    if (!lines.length) return;
    saveBtn.disabled = true;
    saveBtn.textContent = "Đang lưu…";
    try {
      const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
      await Store.addOrder({ items: lines, total: total, note: noteEl.value.trim() });
      showToast(`✅ Đã lưu đơn ${formatPrice(total)}`);
      order = [];
      noteEl.value = "";
      renderOrder();
      renderTiles();
      renderToday();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      showToast("❌ Chưa lưu được: " + err.message);
      saveBtn.disabled = false;
    }
    saveBtn.textContent = "Lưu đơn";
  });


  /* ---------- Xem công thức (chỉ chủ quán) ---------- */
  const recipeDlg = document.getElementById("view-recipe");
  recipeDlg.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => recipeDlg.close()));

  function openRecipeView(id) {
    const it = findItem(id);
    if (!it) return;
    document.getElementById("view-recipe-title").textContent = "Công thức: " + it.name;
    const r = recipes[id];
    const ings = r && r.ingredients ? r.ingredients.filter((x) => x && x.name) : [];
    const steps = r && r.steps ? r.steps.split("\n").map((s) => s.trim()).filter(Boolean) : [];
    document.getElementById("view-recipe-body").innerHTML =
      ings.length || steps.length
        ? `${ings.length
            ? `<h3 class="recipe-h">Nguyên liệu</h3><ul class="recipe-ings">${ings
                .map((x) => `<li><strong>${escapeHtml(x.name)}</strong>${x.amount ? ` — ${escapeHtml(x.amount)}` : ""}</li>`)
                .join("")}</ul>`
            : ""}${steps.length
            ? `<h3 class="recipe-h">Cách làm</h3><ol class="recipe-steps">${steps
                .map((s) => `<li>${escapeHtml(s)}</li>`)
                .join("")}</ol>`
            : ""}`
        : '<p class="muted" style="margin:0">Món này chưa có công thức. Thêm ở trang Quản lý → tab Công thức.</p>';
    recipeDlg.showModal();
  }

  /* ---------- Chấm công ---------- */
  let openShift = null;
  let weekText = "";
  const clockEl = document.getElementById("clock");
  const clockBtn = document.getElementById("clock-btn");
  const clockStatus = document.getElementById("clock-status");

  function fmtDuration(ms) {
    const mins = Math.max(0, Math.floor(ms / 60000));
    return `${Math.floor(mins / 60)} giờ ${mins % 60} phút`;
  }

  async function renderClock() {
    try {
      const [open, week] = await Promise.all([Store.getMyOpenShift(), Store.getShifts(Store.weekKey(), true)]);
      openShift = open;
      const hours = week.filter((x) => x.end).reduce((sum, x) => sum + Store.shiftHours(x), 0);
      weekText = `Tuần này: ${hours.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giờ` +
        (me.hourlyRate ? ` · tạm tính ${formatPrice(Math.round(hours * me.hourlyRate))}` : "");
      clockEl.classList.toggle("on", !!open);
      if (open) {
        clockStatus.innerHTML = `🟢 Đang trong ca từ ${formatTime(open.start)} (${fmtDuration(Date.now() - open.start)})<small>${weekText}</small>`;
        clockBtn.textContent = "Kết thúc ca";
        clockBtn.className = "btn btn-small btn-danger";
      } else {
        clockStatus.innerHTML = `Chưa vào ca<small>${weekText}</small>`;
        clockBtn.textContent = "Bắt đầu ca";
        clockBtn.className = "btn btn-small";
      }
      clockBtn.disabled = false;
    } catch (err) {
      clockStatus.textContent = "Không tải được chấm công: " + err.message;
    }
  }

  clockBtn.addEventListener("click", () => {
    const run = async () => {
      clockBtn.disabled = true;
      try {
        if (openShift) {
          await Store.clockOut(openShift.id);
          showToast(`👋 Đã kết thúc ca (${fmtDuration(Date.now() - openShift.start)})`);
        } else {
          await Store.clockIn();
          showToast("✅ Đã bắt đầu ca lúc " + formatTime(Date.now()));
        }
      } catch (err) {
        showToast("❌ " + err.message);
      }
      renderClock();
    };
    // Kết thúc ca cần bấm 2 lần để tránh bấm nhầm
    if (openShift) confirmClick(clockBtn, "Bấm lần nữa để kết thúc", run);
    else run();
  });
  // Cập nhật số phút trong ca mỗi phút (không cần tải lại dữ liệu)
  setInterval(() => {
    if (openShift && clockBtn.dataset.armed !== "1") {
      clockStatus.innerHTML = `🟢 Đang trong ca từ ${formatTime(openShift.start)} (${fmtDuration(Date.now() - openShift.start)})<small>${weekText}</small>`;
    }
  }, 60000);

  renderFilters();
  renderTiles();
  renderOrder();
  renderToday();
  renderClock();
})();
