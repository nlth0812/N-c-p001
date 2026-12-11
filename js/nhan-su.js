/* =========================================================
   TAB "NHÂN SỰ & LƯƠNG" trong trang quản lý
   Lương tuần = số giờ làm × lương/giờ + thưởng − khoản trừ
   Giờ làm lấy từ các ca (chấm công) có giờ vào và giờ ra.
   ========================================================= */
const HR = (function () {
  let week = Store.weekKey(); // Thứ Hai của tuần đang xem
  let users = [];
  let shifts = [];
  let payroll = {};
  let rows = [];
  let bound = false;

  const listEl = () => document.getElementById("hr-list");

  function fmtHours(h) {
    return h.toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " giờ";
  }
  function shortDate(ms) {
    const d = new Date(ms);
    const days = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return `${days[d.getDay()]} ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  function hhmm(ms) {
    return new Date(ms).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false });
  }
  function weekDates(wk) {
    const [y, m, d] = wk.split("-").map(Number);
    return { start: new Date(y, m - 1, d), end: new Date(y, m - 1, d + 6) };
  }
  function shiftWeek(delta) {
    const { start } = weekDates(week);
    week = Store.weekKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + delta * 7));
    render();
  }

  // Gom dữ liệu thành từng dòng lương
  function buildRows() {
    const byUid = {};
    users
      .filter((u) => u.role === "staff")
      .forEach((u) => (byUid[u.uid] = { uid: u.uid, name: u.name, user: u, shifts: [] }));
    shifts.forEach((s) => {
      // Ca của chủ quán hoặc của nhân viên đã bị xóa vẫn được tính
      if (!byUid[s.staffUid]) {
        const u = users.find((x) => x.uid === s.staffUid);
        byUid[s.staffUid] = { uid: s.staffUid, name: (u && u.name) || s.staffName, user: u || null, shifts: [] };
      }
      byUid[s.staffUid].shifts.push(s);
    });
    return Object.values(byUid)
      .map((r) => {
        const rec = payroll[r.uid] || {};
        const closed = r.shifts.filter((s) => s.end != null);
        const hours = Math.round(closed.reduce((sum, s) => sum + Store.shiftHours(s), 0) * 100) / 100;
        const rate = r.user ? r.user.hourlyRate : Number(rec.rate) || 0;
        const bonus = Number(rec.bonus) || 0;
        const deduction = Number(rec.deduction) || 0;
        const base = Math.round(hours * rate);
        return Object.assign(r, {
          hours: hours,
          rate: rate,
          bonus: bonus,
          deduction: deduction,
          note: rec.note || "",
          paid: !!rec.paid,
          base: base,
          total: base + bonus - deduction,
          open: r.shifts.some((s) => s.end == null),
          deleted: !r.user,
        });
      })
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }

  function renderSummary() {
    const { start, end } = weekDates(week);
    const p2 = (n) => String(n).padStart(2, "0");
    const f = (d) => `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
    document.getElementById("wk-label").textContent =
      (week === Store.weekKey() ? "Tuần này · " : "") + `${f(start)} – ${f(end)}/${end.getFullYear()}`;
    document.getElementById("wk-next").disabled = week >= Store.weekKey();
    document.getElementById("hr-hours").textContent = fmtHours(rows.reduce((s, r) => s + r.hours, 0));
    document.getElementById("hr-total").textContent = formatPrice(rows.reduce((s, r) => s + r.total, 0));
    document.getElementById("hr-unpaid").textContent = formatPrice(
      rows.filter((r) => !r.paid).reduce((s, r) => s + Math.max(0, r.total), 0)
    );
  }

  function card(r) {
    const id = escapeHtml(r.uid);
    const shiftItems = r.shifts.length
      ? r.shifts
          .map(
            (s) => `
        <li>
          <div>
            <strong>${shortDate(s.start)}</strong> · ${hhmm(s.start)} – ${
              s.end ? hhmm(s.end) + " · " + fmtHours(Math.round(Store.shiftHours(s) * 100) / 100) : '<span class="open">đang trong ca</span>'
            }${s.note ? `<br><span class="muted">${escapeHtml(s.note)}</span>` : ""}
          </div>
          <div class="row-actions">
            <button type="button" class="btn btn-ghost btn-small" data-shift-edit="${escapeHtml(s.id)}">Sửa</button>
            <button type="button" class="btn btn-ghost btn-small" data-shift-del="${escapeHtml(s.id)}">Xóa</button>
          </div>
        </li>`
          )
          .join("")
      : '<li class="muted">Chưa có ca nào trong tuần này.</li>';

    return `
    <article class="pay-card${r.paid ? " is-paid" : ""}" data-uid="${id}">
      <div class="pay-head">
        <div>
          <h3>${escapeHtml(r.name)}${r.deleted ? ' <span class="pill pill-grey">Đã xóa tài khoản</span>' : ""}${
            r.open ? ' <span class="pill pill-orange">Đang trong ca</span>' : ""
          }</h3>
          <p class="pay-calc">${r.shifts.filter((s) => s.end).length} ca · <strong>${fmtHours(r.hours)}</strong> × ${formatPrice(r.rate)}/giờ = <strong>${formatPrice(r.base)}</strong></p>
        </div>
        <label class="paid-toggle"><input type="checkbox" data-paid ${r.paid ? "checked" : ""}> Đã trả lương</label>
      </div>
      <div class="pay-fields">
        <label class="field"><span>Lương/giờ (đ)</span><input type="number" inputmode="numeric" min="0" step="1000" data-f="rate" value="${r.rate || ""}" placeholder="VD: 25000"></label>
        <label class="field"><span>Thưởng (đ)</span><input type="number" inputmode="numeric" min="0" step="1000" data-f="bonus" value="${r.bonus || ""}" placeholder="0"></label>
        <label class="field"><span>Trừ / ứng lương (đ)</span><input type="number" inputmode="numeric" min="0" step="1000" data-f="deduction" value="${r.deduction || ""}" placeholder="0"></label>
        <label class="field"><span>Ghi chú</span><input data-f="note" maxlength="120" value="${escapeHtml(r.note)}" placeholder="VD: thưởng doanh số"></label>
      </div>
      <div class="pay-total">
        <span>Tổng lương: <span class="amount">${formatPrice(r.total)}</span></span>
        <button type="button" class="btn btn-small" data-save>Lưu</button>
      </div>
      <details>
        <summary>Xem ca làm (${r.shifts.length})</summary>
        <ul class="shift-list">${shiftItems}</ul>
        <button type="button" class="btn btn-ghost btn-small" data-shift-add>+ Thêm ca</button>
      </details>
    </article>`;
  }

  async function render() {
    bindOnce();
    listEl().innerHTML = '<p class="state">Đang tải…</p>';
    try {
      const [u, s, p] = await Promise.all([Store.listUsers(), Store.getShifts(week, false), Store.getPayroll(week)]);
      users = u;
      shifts = s;
      payroll = {};
      p.forEach((rec) => (payroll[rec.staffUid] = rec));
    } catch (err) {
      listEl().innerHTML = `<p class="state state-error">${escapeHtml(err.message)}</p>`;
      return;
    }
    rows = buildRows();
    renderSummary();
    listEl().innerHTML = rows.length
      ? rows.map(card).join("")
      : '<p class="state">Chưa có nhân viên. Tạo tài khoản ở tab “Nhân viên”.</p>';
  }

  // Lưu 1 dòng lương (lương/giờ lưu vào hồ sơ nhân viên để dùng cho các tuần sau)
  async function saveRow(cardEl, paidOverride) {
    const r = rows.find((x) => x.uid === cardEl.dataset.uid);
    const val = (f) => cardEl.querySelector(`[data-f="${f}"]`).value;
    const num = (f) => Math.max(0, Math.round(Number(val(f)) || 0));
    const rate = num("rate");
    if (r.user && rate !== r.user.hourlyRate) await Store.setHourlyRate(r.uid, rate);
    const base = Math.round(r.hours * rate);
    const rec = {
      weekKey: week,
      staffUid: r.uid,
      staffName: r.name,
      rate: rate,
      hours: r.hours,
      bonus: num("bonus"),
      deduction: num("deduction"),
      note: val("note").trim(),
      total: base + num("bonus") - num("deduction"),
      paid: paidOverride != null ? paidOverride : r.paid,
    };
    await Store.savePayroll(rec);
  }

  /* ---------- Hộp thêm/sửa ca ---------- */
  const dlg = () => document.getElementById("shift-dialog");
  let editingShift = null;

  function toDateInput(ms) {
    return Store.dateKey(new Date(ms));
  }
  function toTimeInput(ms) {
    const d = new Date(ms);
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function openShift(shift, row) {
    editingShift = shift ? Object.assign({}, shift) : { staffUid: row.uid, staffName: row.name, note: "" };
    const form = document.getElementById("shift-form");
    document.getElementById("shift-title").textContent = shift ? "Sửa ca làm" : "Thêm ca làm";
    document.getElementById("shift-who").textContent = editingShift.staffName;
    document.getElementById("shift-error").textContent = "";
    const { start } = weekDates(week);
    form.day.value = shift ? toDateInput(shift.start) : week === Store.weekKey() ? Store.dateKey() : Store.dateKey(start);
    form.startTime.value = shift ? toTimeInput(shift.start) : "07:00";
    form.endTime.value = shift ? (shift.end ? toTimeInput(shift.end) : "") : "11:00";
    form.note.value = shift ? shift.note || "" : "";
    dlg().showModal();
  }

  function bindOnce() {
    if (bound) return;
    bound = true;
    document.getElementById("wk-prev").addEventListener("click", () => shiftWeek(-1));
    document.getElementById("wk-next").addEventListener("click", () => shiftWeek(1));

    listEl().addEventListener("click", async (e) => {
      const cardEl = e.target.closest(".pay-card");
      if (!cardEl) return;
      const row = rows.find((x) => x.uid === cardEl.dataset.uid);

      const saveBtn = e.target.closest("[data-save]");
      if (saveBtn) {
        saveBtn.disabled = true;
        try {
          await saveRow(cardEl);
          showToast("✅ Đã lưu lương " + row.name);
          render();
        } catch (err) {
          showToast("❌ " + err.message);
          saveBtn.disabled = false;
        }
        return;
      }
      if (e.target.closest("[data-shift-add]")) return openShift(null, row);
      const edit = e.target.closest("[data-shift-edit]");
      if (edit) return openShift(shifts.find((s) => s.id === edit.dataset.shiftEdit), row);
      const del = e.target.closest("[data-shift-del]");
      if (del) {
        confirmClick(del, "Chắc chắn?", async () => {
          try {
            await Store.deleteShift(del.dataset.shiftDel);
            showToast("Đã xóa ca");
            render();
          } catch (err) {
            showToast("❌ " + err.message);
          }
        });
      }
    });

    listEl().addEventListener("change", async (e) => {
      const box = e.target.closest("[data-paid]");
      if (!box) return;
      const cardEl = box.closest(".pay-card");
      box.disabled = true;
      try {
        await saveRow(cardEl, box.checked);
        showToast(box.checked ? "✅ Đã đánh dấu đã trả lương" : "Đã bỏ đánh dấu");
        render();
      } catch (err) {
        showToast("❌ " + err.message);
        box.checked = !box.checked;
        box.disabled = false;
      }
    });

    dlg().querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => dlg().close()));
    document.getElementById("shift-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const errorEl = document.getElementById("shift-error");
      if (!form.day.value || !form.startTime.value) return (errorEl.textContent = "Vui lòng chọn ngày và giờ vào ca.");
      const start = new Date(`${form.day.value}T${form.startTime.value}`).getTime();
      let end = null;
      if (form.endTime.value) {
        end = new Date(`${form.day.value}T${form.endTime.value}`).getTime();
        if (end <= start) end += 24 * 3600000; // ra ca sau nửa đêm
      }
      const shift = Object.assign(editingShift, { start: start, end: end, note: form.note.value.trim() });
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true;
      try {
        await Store.saveShift(shift);
        dlg().close();
        const newWeek = Store.weekKey(start);
        if (newWeek !== week) {
          week = newWeek;
          showToast("Đã lưu ca (chuyển sang tuần của ca này)");
        } else showToast("✅ Đã lưu ca");
        render();
      } catch (err) {
        errorEl.textContent = err.message;
      }
      btn.disabled = false;
    });
  }

  return { render: render };
})();
