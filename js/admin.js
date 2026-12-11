/* Trang quản lý của chủ quán: doanh thu, menu & ảnh, thông tin quán, nhân viên */
(async function () {
  const me = await requireRole(["admin"]);
  if (!me) return;

  let usingDefaults = false;
  async function reloadData() {
    const data = await Store.loadPublic();
    usingDefaults = data.usingDefaults;
    Store.applyPublic(data);
  }
  try {
    await reloadData();
  } catch (err) {
    document.querySelector("main").innerHTML = `<p class="state state-error">${escapeHtml(err.message)}</p>`;
    return;
  }
  renderTopbar(me, "admin");

  /* ================= Tab ================= */
  const tabs = document.querySelectorAll("[data-tab]");
  function openTab(name) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === name)));
    document.querySelectorAll(".tab-panel").forEach((p) => (p.hidden = p.id !== "tab-" + name));
    if (name === "revenue") renderRevenue();
    if (name === "menu") renderItems();
    if (name === "recipes") renderRecipes();
    if (name === "shop") fillShopForm();
    if (name === "staff") renderStaff();
    if (name === "hr") HR.render();
  }
  tabs.forEach((t) => t.addEventListener("click", () => openTab(t.dataset.tab)));

  /* ================= Doanh thu ================= */
  const dateEl = document.getElementById("rev-date");
  dateEl.value = Store.dateKey();
  dateEl.max = Store.dateKey();
  dateEl.addEventListener("change", renderRevenue);

  function lastDays(endKey, n) {
    const [y, m, d] = endKey.split("-").map(Number);
    const keys = [];
    for (let i = n - 1; i >= 0; i--) keys.push(Store.dateKey(new Date(y, m - 1, d - i)));
    return keys;
  }

  async function renderRevenue() {
    const day = dateEl.value || Store.dateKey();
    const keys = lastDays(day, 7);
    const ordersBody = document.getElementById("rev-orders");
    ordersBody.innerHTML = '<tr><td colspan="5" class="muted">Đang tải…</td></tr>';
    let orders;
    try {
      orders = await Store.getOrders(keys, false);
    } catch (err) {
      ordersBody.innerHTML = `<tr><td colspan="5" class="state-error">${escapeHtml(err.message)}</td></tr>`;
      return;
    }
    const valid = orders.filter((o) => o.status !== "cancelled");
    const dayOrders = orders.filter((o) => o.dateKey === day);
    const dayValid = dayOrders.filter((o) => o.status !== "cancelled");

    // Thẻ số liệu
    const revenue = dayValid.reduce((s, o) => s + o.total, 0);
    const cups = dayValid.reduce((s, o) => s + o.items.reduce((a, l) => a + l.qty, 0), 0);
    document.getElementById("stat-revenue").textContent = formatPrice(revenue);
    document.getElementById("stat-orders").textContent = dayValid.length;
    document.getElementById("stat-cups").textContent = cups;

    // Từng món
    const byItem = {};
    dayValid.forEach((o) =>
      o.items.forEach((l) => {
        const row = byItem[l.name] || (byItem[l.name] = { name: l.name, qty: 0, money: 0 });
        row.qty += l.qty;
        row.money += l.qty * l.price;
      })
    );
    const rows = Object.values(byItem).sort((a, b) => b.qty - a.qty);
    document.getElementById("rev-items").innerHTML = rows.length
      ? rows
          .map((r) => `<tr><td>${escapeHtml(r.name)}</td><td class="num">${r.qty}</td><td class="num">${formatPrice(r.money)}</td></tr>`)
          .join("")
      : '<tr><td colspan="3" class="muted">Chưa bán món nào trong ngày này.</td></tr>';

    // 7 ngày
    const perDay = keys.map((k) => ({
      key: k,
      total: valid.filter((o) => o.dateKey === k).reduce((s, o) => s + o.total, 0),
    }));
    const max = Math.max(1, ...perDay.map((d) => d.total));
    document.getElementById("rev-week").innerHTML = perDay
      .map((d) => {
        const [, mm, dd] = d.key.split("-");
        const label = new Date(d.key + "T12:00:00").toLocaleDateString("vi-VN", { weekday: "short" });
        return `<li class="${d.key === day ? "today" : ""}">
          <span>${label} ${dd}/${mm}</span>
          <span class="track"><span class="fill" style="width:${((d.total / max) * 100).toFixed(1)}%"></span></span>
          <span class="val">${formatPrice(d.total)}</span>
        </li>`;
      })
      .join("");

    // Danh sách đơn
    ordersBody.innerHTML = dayOrders.length
      ? dayOrders
          .map(
            (o) => `
        <tr class="${o.status === "cancelled" ? "cancelled" : ""}">
          <td style="white-space:nowrap">${formatTime(o.createdAtMs)}</td>
          <td>${escapeHtml(orderSummary(o))}${o.note ? `<br><span class="muted">${escapeHtml(o.note)}</span>` : ""}</td>
          <td>${escapeHtml(o.staffName || "")}</td>
          <td class="num">${formatPrice(o.total)}</td>
          <td class="num">${
            o.status === "cancelled"
              ? `<button type="button" class="btn btn-ghost btn-small" data-restore="${escapeHtml(o.id)}">Khôi phục</button>`
              : `<button type="button" class="btn btn-ghost btn-small" data-cancel="${escapeHtml(o.id)}">Hủy</button>`
          }</td>
        </tr>`
          )
          .join("")
      : '<tr><td colspan="5" class="muted">Không có đơn nào trong ngày này.</td></tr>';
  }

  document.getElementById("rev-orders").addEventListener("click", (e) => {
    const cancel = e.target.closest("[data-cancel]");
    const restore = e.target.closest("[data-restore]");
    if (cancel) {
      confirmClick(cancel, "Chắc chắn hủy?", async () => {
        try {
          await Store.setOrderStatus(cancel.dataset.cancel, "cancelled");
          showToast("Đã hủy đơn");
          renderRevenue();
        } catch (err) {
          showToast("❌ " + err.message);
        }
      });
    }
    if (restore) {
      Store.setOrderStatus(restore.dataset.restore, "done")
        .then(() => {
          showToast("Đã khôi phục đơn");
          renderRevenue();
        })
        .catch((err) => showToast("❌ " + err.message));
    }
  });

  /* ================= Menu & ảnh ================= */
  const itemsEl = document.getElementById("admin-items");
  const dialog = document.getElementById("item-dialog");
  const itemForm = document.getElementById("item-form");
  const preview = document.getElementById("img-preview");
  let editing = null; // món đang sửa
  let editingImage = "";

  document.getElementById("item-category").innerHTML = MENU_CATEGORIES.map(
    (c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`
  ).join("");

  function renderSeedBox() {
    const box = document.getElementById("seed-box");
    if (Store.isDemo || !usingDefaults) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = `<div class="panel" style="margin-bottom:12px;background:#FFF4D6">
      <p style="margin-top:0"><strong>Firebase chưa có menu.</strong> Khách đang thấy menu mẫu. Bấm nút dưới để chép 12 món mẫu và thông tin quán lên Firebase, sau đó sửa từng món.</p>
      <button type="button" class="btn" id="btn-seed">Đưa dữ liệu mẫu lên Firebase</button></div>`;
    document.getElementById("btn-seed").addEventListener("click", async (e) => {
      const seedBtn = e.currentTarget;
      seedBtn.disabled = true;
      try {
        await Store.seedDefaults();
        await reloadData();
        showToast("✅ Đã đưa dữ liệu lên Firebase");
        renderItems();
      } catch (err) {
        showToast("❌ " + err.message);
        seedBtn.disabled = false;
      }
    });
  }

  function renderItems() {
    renderSeedBox();
    itemsEl.innerHTML = MENU_ITEMS.length
      ? MENU_ITEMS.map(
          (it) => `
      <li class="admin-item">
        <div class="thumb">${itemImage(it)}</div>
        <div>
          <div class="name">${escapeHtml(it.name)}
            ${it.available === false ? '<span class="pill pill-grey">Tạm hết</span>' : ""}
            ${it.bestSeller ? '<span class="pill pill-orange">Bán chạy</span>' : ""}</div>
          <div class="meta">${escapeHtml(categoryName(it.category))} · <strong>${formatPrice(it.price)}</strong></div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-ghost btn-small" data-toggle="${escapeHtml(it.id)}">${it.available === false ? "Mở bán" : "Hết món"}</button>
          <button type="button" class="btn btn-small" data-edit="${escapeHtml(it.id)}">Sửa</button>
        </div>
      </li>`
        ).join("")
      : '<li class="state">Chưa có món nào. Bấm “+ Thêm món”.</li>';
  }

  function setPreview() {
    preview.innerHTML = itemImage({
      image: editingImage,
      color: (editing && editing.color) || "#9CCB6B",
      emoji: (editing && editing.emoji) || "🥤",
      name: itemForm.name.value || "món",
    });
  }

  function openItem(item) {
    editing = item;
    editingImage = item ? item.image || "" : "";
    document.getElementById("item-dialog-title").textContent = item ? "Sửa món" : "Thêm món mới";
    document.getElementById("item-error").textContent = "";
    itemForm.name.value = item ? item.name : "";
    itemForm.price.value = item ? item.price : "";
    itemForm.category.value = item ? item.category : MENU_CATEGORIES[0].id;
    itemForm.description.value = item ? item.description || "" : "";
    itemForm.ingredients.value = item ? (item.ingredients || []).join(", ") : "";
    itemForm.available.checked = item ? item.available !== false : true;
    itemForm.bestSeller.checked = item ? !!item.bestSeller : false;
    // Nút xóa món chỉ khi đang sửa
    let del = document.getElementById("item-delete");
    if (del) del.remove();
    if (item) {
      del = document.createElement("button");
      del.type = "button";
      del.id = "item-delete";
      del.className = "btn btn-danger";
      del.style.marginRight = "auto";
      del.textContent = "Xóa món";
      del.addEventListener("click", () =>
        confirmClick(del, "Chắc chắn xóa?", async () => {
          try {
            await Store.deleteItem(item.id);
            await reloadData();
            dialog.close();
            renderItems();
            showToast("Đã xóa " + item.name);
          } catch (err) {
            document.getElementById("item-error").textContent = err.message;
          }
        })
      );
      itemForm.querySelector(".dialog-foot").prepend(del);
    }
    setPreview();
    dialog.showModal();
  }

  // Thu nhỏ ảnh về 480×480, nén JPEG để lưu nhẹ
  function compressImage(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) return reject(new Error("File này không phải ảnh."));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const size = 480;
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        let quality = 0.78;
        let data = canvas.toDataURL("image/jpeg", quality);
        while (data.length > 120000 && quality > 0.4) {
          quality -= 0.1;
          data = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(data);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG."));
      };
      img.src = url;
    });
  }

  document.getElementById("img-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    preview.innerHTML = '<p class="muted" style="padding:8px;font-size:.8rem">Đang xử lý…</p>';
    try {
      editingImage = await compressImage(file);
    } catch (err) {
      document.getElementById("item-error").textContent = err.message;
    }
    setPreview();
  });
  document.getElementById("img-remove").addEventListener("click", () => {
    editingImage = "";
    setPreview();
  });
  dialog.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => dialog.close()));

  function slugify(text) {
    return (
      text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "mon"
    );
  }

  itemForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById("item-error");
    const name = itemForm.name.value.trim();
    const price = Number(itemForm.price.value);
    if (!name) return (errorEl.textContent = "Vui lòng nhập tên món.");
    if (!Number.isFinite(price) || price <= 0) return (errorEl.textContent = "Giá phải là số lớn hơn 0.");

    const item = Object.assign({}, editing || {}, {
      id: editing ? editing.id : slugify(name) + "-" + Date.now().toString(36),
      name: name,
      price: Math.round(price),
      category: itemForm.category.value,
      description: itemForm.description.value.trim(),
      ingredients: itemForm.ingredients.value.split(",").map((s) => s.trim()).filter(Boolean),
      image: editingImage,
      available: itemForm.available.checked,
      bestSeller: itemForm.bestSeller.checked,
    });
    if (!editing) {
      item.color = "#9CCB6B";
      item.emoji = "🥤";
      item.order = MENU_ITEMS.length;
    }
    const btn = document.getElementById("item-save");
    btn.disabled = true;
    btn.textContent = "Đang lưu…";
    try {
      await Store.saveItem(item);
      await reloadData();
      dialog.close();
      renderItems();
      showToast("✅ Đã lưu " + name);
    } catch (err) {
      errorEl.textContent = err.message;
    }
    btn.disabled = false;
    btn.textContent = "Lưu món";
  });

  document.getElementById("btn-add-item").addEventListener("click", () => openItem(null));
  itemsEl.addEventListener("click", async (e) => {
    const edit = e.target.closest("[data-edit]");
    const toggle = e.target.closest("[data-toggle]");
    if (edit) openItem(MENU_ITEMS.find((it) => it.id === edit.dataset.edit));
    if (toggle) {
      const it = MENU_ITEMS.find((x) => x.id === toggle.dataset.toggle);
      toggle.disabled = true;
      try {
        await Store.saveItem(Object.assign({}, it, { available: it.available === false }));
        await reloadData();
        renderItems();
      } catch (err) {
        showToast("❌ " + err.message);
        toggle.disabled = false;
      }
    }
  });

  /* ================= Công thức ================= */
  const recipeDialog = document.getElementById("recipe-dialog");
  const recipeForm = document.getElementById("recipe-form");
  const ingsEl = document.getElementById("recipe-ings");
  let recipes = {}; // id món -> công thức
  let recipeItem = null; // món đang sửa công thức

  async function renderRecipes() {
    const listEl = document.getElementById("recipe-list");
    listEl.innerHTML = '<li class="state">Đang tải…</li>';
    try {
      recipes = await Store.getRecipes();
    } catch (err) {
      listEl.innerHTML = `<li class="state state-error">${escapeHtml(err.message)}</li>`;
      return;
    }
    listEl.innerHTML = MENU_ITEMS.length
      ? MENU_ITEMS.map((it) => {
          const r = recipes[it.id];
          const nIng = r && r.ingredients ? r.ingredients.filter((x) => x.name).length : 0;
          const hasSteps = !!(r && r.steps && r.steps.trim());
          const status =
            !nIng && !hasSteps
              ? '<span class="recipe-none">Chưa có công thức</span>'
              : `${nIng} nguyên liệu${hasSteps ? " · có cách làm" : ""}`;
          return `
      <li class="admin-item">
        <div class="thumb">${itemImage(it)}</div>
        <div>
          <div class="name">${escapeHtml(it.name)}</div>
          <div class="meta">${status}</div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-small" data-recipe-edit="${escapeHtml(it.id)}">${r ? "Sửa" : "+ Thêm"}</button>
        </div>
      </li>`;
        })
          .join("")
      : '<li class="state">Chưa có món nào. Hãy thêm món ở tab “Menu & ảnh”.</li>';
    renderPresetHint();
  }

  /* ---------- Công thức mẫu (js/recipe-data.js) ---------- */
  const normName = (s) =>
    String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();

  // Tìm món trong menu ứng với công thức mẫu: khớp id trước, rồi khớp tên
  function presetItem(p) {
    const names = [p.name].concat(p.aliases || []).map(normName);
    return MENU_ITEMS.find((it) => it.id === p.id) || MENU_ITEMS.find((it) => names.includes(normName(it.name)));
  }

  // Những việc cần làm: món phải tạo mới, món cần thêm công thức (chỉ món CHƯA có công thức)
  function presetPlan() {
    const newItems = [];
    const fills = [];
    RECIPE_PRESETS.forEach((p) => {
      const it = presetItem(p);
      if (!it) newItems.push(p);
      const id = it ? it.id : p.id;
      if (!recipes[id]) fills.push({ id: id, preset: p });
    });
    return { newItems: newItems, fills: fills };
  }

  function renderPresetHint() {
    const btn = document.getElementById("btn-recipe-presets");
    const hint = document.getElementById("recipe-presets-hint");
    const plan = presetPlan();
    btn.hidden = !plan.fills.length;
    hint.textContent = plan.fills.length
      ? `Có ${RECIPE_PRESETS.length} công thức mẫu (ly 500ml): sẽ thêm công thức cho ${plan.fills.length} món` +
        (plan.newItems.length ? `, trong đó tạo mới ${plan.newItems.length} món chưa có trong menu (giá mẫu, nhớ sửa giá ở tab Menu & ảnh).` : ".") +
        " Công thức đã có sẽ được giữ nguyên."
      : "";
  }

  document.getElementById("btn-recipe-presets").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    confirmClick(btn, "Bấm lần nữa để thêm", async () => {
      btn.disabled = true;
      btn.textContent = "Đang thêm…";
      try {
        // Firebase chưa có menu thì chép menu mẫu lên trước, tránh mất các món mẫu
        if (!Store.isDemo && usingDefaults) {
          await Store.seedDefaults();
          await reloadData();
        }
        const plan = presetPlan();
        let order = MENU_ITEMS.reduce((m, it) => Math.max(m, it.order ?? 0), 0);
        for (const p of plan.newItems) {
          await Store.saveItem({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.price,
            description: p.ingredients.map((x) => x[0]).filter((n) => !/^(syrup|nước lọc)$/i.test(n)).join(", "),
            ingredients: p.ingredients.map((x) => x[0]),
            image: "",
            color: p.color,
            emoji: p.emoji,
            bestSeller: false,
            available: true,
            order: ++order,
          });
        }
        for (const f of plan.fills) {
          await Store.saveRecipe(f.id, {
            ingredients: f.preset.ingredients.map((x) => ({ name: x[0], amount: x[1] })),
            steps: f.preset.steps,
          });
        }
        await reloadData();
        showToast(`✅ Đã thêm ${plan.fills.length} công thức` + (plan.newItems.length ? `, ${plan.newItems.length} món mới` : ""));
      } catch (err) {
        showToast("❌ " + err.message);
      }
      btn.disabled = false;
      btn.textContent = "📥 Thêm công thức mẫu";
      renderRecipes();
    });
  });

  // Một dòng nhập nguyên liệu (tên + lượng + nút bỏ)
  function ingRow(ing) {
    const row = document.createElement("div");
    row.className = "ing-row";
    row.innerHTML = `
      <input name="ingName" maxlength="60" placeholder="VD: Cam sành" aria-label="Tên nguyên liệu">
      <input name="ingAmount" maxlength="40" placeholder="Lượng, VD: 2 quả" aria-label="Số lượng">
      <button type="button" class="icon-btn" data-remove-ing aria-label="Bỏ nguyên liệu này">×</button>`;
    row.querySelector("[name=ingName]").value = ing && ing.name ? ing.name : "";
    row.querySelector("[name=ingAmount]").value = ing && ing.amount ? ing.amount : "";
    return row;
  }

  document.getElementById("recipe-add-ing").addEventListener("click", () => {
    ingsEl.appendChild(ingRow(null));
    ingsEl.lastElementChild.querySelector("[name=ingName]").focus();
  });

  ingsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-ing]");
    if (!btn) return;
    if (ingsEl.children.length > 1) btn.closest(".ing-row").remove();
    else btn.closest(".ing-row").querySelectorAll("input").forEach((i) => (i.value = "")); // giữ lại 1 dòng trắng
  });

  function openRecipe(item) {
    recipeItem = item;
    document.getElementById("recipe-dialog-title").textContent = "Công thức: " + item.name;
    document.getElementById("recipe-error").textContent = "";
    const r = recipes[item.id] || {};
    ingsEl.innerHTML = "";
    const ings = (r.ingredients || []).filter((x) => x && x.name);
    (ings.length ? ings : [null]).forEach((ing) => ingsEl.appendChild(ingRow(ing)));
    recipeForm.steps.value = r.steps || "";
    recipeDialog.showModal();
  }

  recipeDialog.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => recipeDialog.close()));

  recipeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById("recipe-error");
    const ingredients = Array.from(ingsEl.querySelectorAll(".ing-row"))
      .map((row) => ({
        name: row.querySelector("[name=ingName]").value.trim(),
        amount: row.querySelector("[name=ingAmount]").value.trim(),
      }))
      .filter((x) => x.name);
    const steps = recipeForm.steps.value.trim();
    const empty = !ingredients.length && !steps; // trống = xóa công thức
    const btn = document.getElementById("recipe-save");
    btn.disabled = true;
    btn.textContent = "Đang lưu…";
    try {
      await Store.saveRecipe(recipeItem.id, { ingredients: ingredients, steps: steps });
      recipeDialog.close();
      renderRecipes();
      showToast(empty ? "Công thức trống nên đã xóa" : "✅ Đã lưu công thức " + recipeItem.name);
    } catch (err) {
      errorEl.textContent = err.message;
    }
    btn.disabled = false;
    btn.textContent = "Lưu công thức";
  });

  document.getElementById("recipe-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-recipe-edit]");
    if (b) openRecipe(MENU_ITEMS.find((it) => it.id === b.dataset.recipeEdit));
  });

  /* ================= Thông tin quán ================= */
  const shopForm = document.getElementById("shop-form");
  const shopFields = ["name", "tagline", "slogan", "phone", "phoneDisplay", "zaloLink", "address", "mapLink", "about"];

  function fillShopForm() {
    shopFields.forEach((f) => (shopForm[f].value = SHOP_INFO[f] || ""));
    shopForm.openingHours.value = (SHOP_INFO.openingHours || []).map((h) => `${h.days} | ${h.time}`).join("\n");
    document.getElementById("shop-error").textContent = "";
  }

  shopForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById("shop-error");
    const shop = {};
    shopFields.forEach((f) => (shop[f] = shopForm[f].value.trim()));
    shop.phone = shop.phone.replace(/[^\d+]/g, "");
    if (!shop.name || !shop.address) return (errorEl.textContent = "Vui lòng nhập tên quán và địa chỉ.");
    if (!/^(\+84|0)\d{9,10}$/.test(shop.phone)) return (errorEl.textContent = "Số điện thoại chưa đúng (VD: 0901234567).");
    if (!shop.phoneDisplay) shop.phoneDisplay = shop.phone;
    shop.openingHours = shopForm.openingHours.value
      .split("\n")
      .map((line) => line.split("|").map((s) => s.trim()))
      .filter((p) => p[0])
      .map((p) => ({ days: p[0], time: p[1] || "" }));

    const btn = shopForm.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      await Store.saveShop(shop);
      await reloadData();
      renderTopbar(me, "admin");
      errorEl.textContent = "";
      showToast("✅ Đã lưu thông tin quán");
    } catch (err) {
      errorEl.textContent = err.message;
    }
    btn.disabled = false;
  });

  /* ================= Nhân viên ================= */
  if (Store.isDemo) {
    document.getElementById("staff-demo-note").innerHTML =
      '<p class="warn-box">⚠️ Đang ở <strong>chế độ thử</strong>: tài khoản tạo ở đây chỉ có trên máy này, KHÔNG lên Firebase, nhân viên không đăng nhập được ở máy khác. Hãy dùng web trên Netlify (đã có cấu hình Firebase).</p>';
  }

  let staffCache = [];
  async function renderStaff() {
    const body = document.getElementById("staff-list");
    body.innerHTML = '<tr><td colspan="4" class="muted">Đang tải…</td></tr>';
    try {
      const users = await Store.listUsers();
      staffCache = users;
      body.innerHTML = users
        .map(
          (u) => `
        <tr class="${u.active ? "" : "cancelled"}">
          <td>${escapeHtml(u.name)}</td>
          <td>${escapeHtml(u.email)}</td>
          <td>${u.role === "admin" ? "Chủ quán" : "Nhân viên"}${u.active ? "" : ' <span class="pill pill-grey">Đã khóa</span>'}</td>
          <td class="num"><div class="row-actions">${
            u.uid === me.uid
              ? '<span class="muted">Bạn</span>'
              : `${Store.isDemo ? "" : `<button type="button" class="btn btn-ghost btn-small" data-reset="${escapeHtml(u.email)}">Đặt lại mật khẩu</button>`}
                 <button type="button" class="btn btn-ghost btn-small" data-active="${escapeHtml(u.uid)}" data-to="${!u.active}">${u.active ? "Khóa" : "Mở khóa"}</button>
                 <button type="button" class="btn btn-ghost btn-small btn-del" data-delete="${escapeHtml(u.uid)}">Xóa</button>`
          }</div></td>
        </tr>`
        )
        .join("");
    } catch (err) {
      body.innerHTML = `<tr><td colspan="4" class="state-error">${escapeHtml(err.message)}</td></tr>`;
    }
  }

  document.getElementById("staff-list").addEventListener("click", async (e) => {
    const delBtn = e.target.closest("[data-delete]");
    if (delBtn) return openDelete(staffCache.find((u) => u.uid === delBtn.dataset.delete));
    const reset = e.target.closest("[data-reset]");
    if (reset) {
      const email = reset.dataset.reset;
      confirmClick(reset, "Gửi email?", async () => {
        reset.disabled = true;
        try {
          await Store.sendPasswordReset(email);
          showToast("📧 Đã gửi link đặt lại mật khẩu tới " + email);
        } catch (err) {
          showToast("❌ " + err.message);
        }
        reset.disabled = false;
        reset.textContent = "Đặt lại mật khẩu";
      });
      return;
    }
    const b = e.target.closest("[data-active]");
    if (!b) return;
    b.disabled = true;
    try {
      await Store.setUserActive(b.dataset.active, b.dataset.to === "true");
      renderStaff();
    } catch (err) {
      showToast("❌ " + err.message);
      b.disabled = false;
    }
  });

  const staffForm = document.getElementById("staff-form");
  const resultEl = document.getElementById("staff-result");
  staffForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById("staff-error");
    resultEl.innerHTML = "";
    const info = {
      name: staffForm.name.value.trim(),
      email: staffForm.email.value.trim(),
      password: staffForm.password.value.trim(),
    };
    if (!info.name || !info.email || !info.password) return (errorEl.textContent = "Vui lòng nhập đủ tên, email và mật khẩu.");
    if (!/^\S+@\S+\.\S+$/.test(info.email)) return (errorEl.textContent = "Email không hợp lệ.");
    if (info.password.length < 6) return (errorEl.textContent = "Mật khẩu cần ít nhất 6 ký tự.");
    const btn = staffForm.querySelector("[type=submit]");
    btn.disabled = true;
    btn.textContent = "Đang tạo và kiểm tra…";
    errorEl.textContent = "";
    try {
      const acc = await Store.createStaff(info);
      staffForm.reset();
      const text = `Tài khoản nhân viên ${SHOP_INFO.name}\nTrang đăng nhập: ${new URL("dang-nhap.html", location.href).href}\nEmail: ${acc.email}\nMật khẩu: ${acc.password}`;
      resultEl.innerHTML = `
        <div class="result-box" role="status">
          <p>✅ Đã tạo ${Store.isDemo ? "(chế độ thử)" : "trên Firebase và <strong>đăng nhập thử thành công</strong>"} cho <strong>${escapeHtml(info.name)}</strong>.</p>
          <p>Email: <code>${escapeHtml(acc.email)}</code><br>Mật khẩu: <code>${escapeHtml(acc.password)}</code></p>
          <button type="button" class="btn btn-small" id="copy-acc">Sao chép để gửi nhân viên</button>
        </div>`;
      document.getElementById("copy-acc").addEventListener("click", async (ev) => {
        const b = ev.currentTarget;
        try {
          await navigator.clipboard.writeText(text);
          b.textContent = "Đã sao chép ✓";
        } catch (err) {
          b.textContent = "Không sao chép được, hãy chép tay";
        }
      });
      renderStaff();
    } catch (err) {
      errorEl.textContent = err.message;
    }
    btn.disabled = false;
    btn.textContent = "Tạo tài khoản";
  });


  /* ----- Xóa tài khoản nhân viên ----- */
  const delDialog = document.getElementById("del-dialog");
  const delForm = document.getElementById("del-form");
  let deleting = null;
  function openDelete(user) {
    if (!user) return;
    deleting = user;
    document.getElementById("del-title").textContent = "Xóa tài khoản " + user.name;
    document.getElementById("del-who").innerHTML = `Xóa <strong>${escapeHtml(user.name)}</strong> (${escapeHtml(user.email)})?`;
    document.getElementById("del-error").textContent = "";
    delForm.password.value = "";
    delForm.password.closest(".field").hidden = Store.isDemo;
    delDialog.showModal();
  }
  delDialog.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => delDialog.close()));
  delForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("del-submit");
    btn.disabled = true;
    btn.textContent = "Đang xóa…";
    try {
      const res = await Store.deleteStaff(deleting, delForm.password.value);
      delDialog.close();
      if (res.authDeleted) {
        resultEl.innerHTML = `<div class="result-box" role="status"><p>🗑️ Đã xóa hẳn tài khoản <strong>${escapeHtml(deleting.name)}</strong>${Store.isDemo ? "" : " khỏi Firebase"}.</p></div>`;
      } else {
        resultEl.innerHTML = `
          <div class="result-box" role="status">
            <p>✅ <strong>${escapeHtml(deleting.name)}</strong> đã bị gỡ quyền và <strong>không đăng nhập được nữa</strong>.</p>
            <p>Để xóa hẳn khỏi Firebase: mở trang dưới → tìm <code>${escapeHtml(deleting.email)}</code> → bấm ⋮ → <em>Delete account</em>.</p>
            <a class="btn btn-small" href="${escapeHtml(Store.authConsoleUrl())}" target="_blank" rel="noopener">Mở Firebase Authentication ↗</a>
          </div>`;
      }
      resultEl.scrollIntoView({ behavior: "smooth", block: "center" });
      renderStaff();
    } catch (err) {
      document.getElementById("del-error").textContent = err.message;
    }
    btn.disabled = false;
    btn.textContent = "Xóa tài khoản";
  });

  openTab("revenue");
})();
