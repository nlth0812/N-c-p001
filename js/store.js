/* =========================================================
   LỚP DỮ LIỆU — mọi trang đọc/ghi dữ liệu qua đây.
   Có 2 chế độ:
     • Firebase  : khi js/firebase-config.js có apiKey
     • Chế độ thử: lưu trong localStorage của trình duyệt
   Không cần sửa file này.
   ========================================================= */
const Store = (function () {
  const DEMO = !(typeof FIREBASE_CONFIG !== "undefined" && FIREBASE_CONFIG.apiKey);
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

  // Giữ bản gốc của dữ liệu mẫu trước khi trang thay đổi nó
  const DEFAULT_SHOP = JSON.parse(JSON.stringify(SHOP_INFO));
  const DEFAULT_ITEMS = MENU_ITEMS.map((it, i) =>
    Object.assign({ available: true, order: i }, JSON.parse(JSON.stringify(it)))
  );

  let fb = null;
  let readyPromise = null;
  let profileCache;

  /* ---------- Tiện ích ---------- */
  function dateKey(d) {
    d = d || new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function friendlyError(err) {
    const code = (err && err.code) || "";
    const map = {
      "auth/invalid-credential": "Sai email hoặc mật khẩu.",
      "auth/wrong-password": "Sai email hoặc mật khẩu.",
      "auth/user-not-found": "Sai email hoặc mật khẩu.",
      "auth/invalid-email": "Email không hợp lệ.",
      "auth/too-many-requests": "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.",
      "auth/network-request-failed": "Mất kết nối mạng. Kiểm tra wifi/4G rồi thử lại.",
      "auth/email-already-in-use": "Email này đã có tài khoản.",
      "auth/weak-password": "Mật khẩu cần ít nhất 6 ký tự.",
      "auth/operation-not-allowed": "Firebase chưa bật đăng nhập Email/Password (Authentication → Sign-in method).",
      "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "Cấu hình Firebase trong js/firebase-config.js bị sai.",
      "auth/invalid-api-key": "Cấu hình Firebase trong js/firebase-config.js bị sai.",
      "permission-denied": "Tài khoản không có quyền làm việc này (kiểm tra Rules trên Firestore).",
      "unavailable": "Mất kết nối mạng. Kiểm tra wifi/4G rồi thử lại.",
    };
    // Kèm mã lỗi (VD: auth/invalid-credential) để dễ tìm nguyên nhân
    const text = map[code] || (err && err.message) || "Có lỗi xảy ra, vui lòng thử lại.";
    const e = new Error(code ? `${text} (${code})` : text);
    e.code = code;
    return e;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Không tải được Firebase. Kiểm tra kết nối mạng."));
      document.head.appendChild(s);
    });
  }

  function ready() {
    if (readyPromise) return readyPromise;
    readyPromise = DEMO
      ? Promise.resolve()
      : (async () => {
          await loadScript(SDK + "firebase-app-compat.js");
          await Promise.all([
            loadScript(SDK + "firebase-auth-compat.js"),
            loadScript(SDK + "firebase-firestore-compat.js"),
          ]);
          const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
          fb = { app: app, auth: firebase.auth(), db: firebase.firestore() };
        })();
    return readyPromise;
  }

  /* ---------- Chế độ thử: localStorage ---------- */
  const demo = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem("demo-" + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem("demo-" + key, JSON.stringify(value));
      } catch (e) {
        throw new Error("Bộ nhớ trình duyệt đã đầy. Hãy dùng ảnh nhỏ hơn hoặc cài Firebase.");
      }
    },
    users() {
      return demo.get("users", [
        { uid: "demo-admin", email: "admin@demo.vn", password: "123456", name: "Chủ quán", role: "admin", active: true },
        { uid: "demo-nv1", email: "nhanvien@demo.vn", password: "123456", name: "Nhân viên A", role: "staff", active: true },
      ]);
    },
  };

  function sortItems(items) {
    return items.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name, "vi"));
  }

  /* ---------- Menu & thông tin quán ---------- */
  async function loadPublic() {
    await ready();
    if (DEMO) {
      return {
        shop: demo.get("shop", DEFAULT_SHOP),
        items: sortItems(demo.get("menu", DEFAULT_ITEMS)),
        usingDefaults: !demo.get("menu", null),
      };
    }
    try {
      const [shopSnap, menuSnap] = await Promise.all([
        fb.db.collection("settings").doc("shop").get(),
        fb.db.collection("menu").get(),
      ]);
      const items = menuSnap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      return {
        shop: shopSnap.exists ? Object.assign({}, DEFAULT_SHOP, shopSnap.data()) : DEFAULT_SHOP,
        items: items.length ? sortItems(items) : DEFAULT_ITEMS.slice(),
        usingDefaults: items.length === 0,
      };
    } catch (err) {
      throw friendlyError(err);
    }
  }

  // Đưa dữ liệu vào biến chung để các hàm vẽ giao diện dùng
  function applyPublic(data) {
    Object.assign(SHOP_INFO, data.shop);
    MENU_ITEMS.splice(0, MENU_ITEMS.length, ...data.items);
  }

  async function saveShop(shop) {
    await ready();
    if (DEMO) return demo.set("shop", shop);
    try {
      await fb.db.collection("settings").doc("shop").set(shop);
    } catch (err) {
      throw friendlyError(err);
    }
  }

  async function saveItem(item) {
    await ready();
    if (DEMO) {
      const items = demo.get("menu", DEFAULT_ITEMS.slice());
      const i = items.findIndex((it) => it.id === item.id);
      if (i >= 0) items[i] = item;
      else items.push(item);
      return demo.set("menu", items);
    }
    try {
      const data = Object.assign({}, item);
      delete data.id;
      await fb.db.collection("menu").doc(item.id).set(data);
    } catch (err) {
      throw friendlyError(err);
    }
  }

  async function deleteItem(id) {
    await ready();
    if (DEMO) {
      demo.set(
        "recipes",
        Object.fromEntries(Object.entries(demo.get("recipes", {})).filter(([key]) => key !== id))
      );
      return demo.set("menu", demo.get("menu", DEFAULT_ITEMS.slice()).filter((it) => it.id !== id));
    }
    try {
      // Xóa luôn công thức của món (nếu có)
      const batch = fb.db.batch();
      batch.delete(fb.db.collection("menu").doc(id));
      batch.delete(fb.db.collection("recipes").doc(id));
      await batch.commit();
    } catch (err) {
      throw friendlyError(err);
    }
  }

  /* =========================================================
     CÔNG THỨC PHA CHẾ — collection "recipes", mỗi món 1 dòng
     id = id của món: { ingredients: [{name, amount}], steps }
     Chỉ chủ quán được xem/sửa (xem firestore.rules).
     ========================================================= */
  function recipeEmpty(recipe) {
    return (
      !(recipe.steps && recipe.steps.trim()) &&
      !(recipe.ingredients || []).some((x) => x.name && x.name.trim())
    );
  }

  // Trả về map: id món -> công thức
  async function getRecipes() {
    await ready();
    if (DEMO) return demo.get("recipes", {});
    try {
      const snap = await fb.db.collection("recipes").get();
      const map = {};
      snap.docs.forEach((d) => (map[d.id] = d.data()));
      return map;
    } catch (err) {
      throw friendlyError(err);
    }
  }

  // Công thức trống (không nguyên liệu, không cách làm) thì xóa hẳn dòng
  async function saveRecipe(itemId, recipe) {
    await ready();
    if (DEMO) {
      const map = demo.get("recipes", {});
      if (recipeEmpty(recipe)) delete map[itemId];
      else map[itemId] = recipe;
      return demo.set("recipes", map);
    }
    try {
      if (recipeEmpty(recipe)) await fb.db.collection("recipes").doc(itemId).delete();
      else await fb.db.collection("recipes").doc(itemId).set(recipe);
    } catch (err) {
      throw friendlyError(err);
    }
  }

  // Lần đầu dùng Firebase: chép 12 món mẫu + thông tin quán lên
  async function seedDefaults() {
    await ready();
    if (DEMO) {
      demo.set("menu", DEFAULT_ITEMS.slice());
      return;
    }
    try {
      const batch = fb.db.batch();
      DEFAULT_ITEMS.forEach((it) => {
        const data = Object.assign({}, it);
        delete data.id;
        batch.set(fb.db.collection("menu").doc(it.id), data);
      });
      batch.set(fb.db.collection("settings").doc("shop"), DEFAULT_SHOP, { merge: true });
      await batch.commit();
    } catch (err) {
      throw friendlyError(err);
    }
  }

  /* ---------- Đăng nhập ---------- */
  async function login(email, password) {
    await ready();
    email = String(email).trim().toLowerCase();
    password = String(password).trim();
    if (DEMO) {
      const u = demo.users().find((x) => x.email === email && x.password === password);
      if (!u) throw new Error("Sai email hoặc mật khẩu. (Đang ở CHẾ ĐỘ THỬ — chưa kết nối Firebase, chỉ dùng được tài khoản mẫu.)");
      if (!u.active) throw new Error("Tài khoản đã bị khóa. Liên hệ chủ quán.");
      demo.set("session", u.uid);
      profileCache = undefined;
      return publicProfile(u);
    }
    try {
      const cred = await fb.auth.signInWithEmailAndPassword(email, password);
      const snap = await fb.db.collection("users").doc(cred.user.uid).get();
      if (!snap.exists || !snap.data().active) {
        await fb.auth.signOut();
        throw new Error(
          snap.exists ? "Tài khoản đã bị khóa. Liên hệ chủ quán." : "Tài khoản chưa được cấp quyền nhân viên."
        );
      }
      profileCache = undefined;
      return publicProfile(Object.assign({ uid: cred.user.uid, email: email }, snap.data()));
    } catch (err) {
      throw err.code ? friendlyError(err) : err;
    }
  }

  function publicProfile(u) {
    return {
      uid: u.uid,
      email: u.email,
      name: u.name || u.email,
      role: u.role,
      active: u.active,
      hourlyRate: Number(u.hourlyRate) || 0,
    };
  }

  async function logout() {
    await ready();
    profileCache = undefined;
    if (DEMO) return demo.set("session", null);
    await fb.auth.signOut();
  }

  // Người đang đăng nhập (hoặc null)
  async function getProfile() {
    if (profileCache !== undefined) return profileCache;
    await ready();
    if (DEMO) {
      const uid = demo.get("session", null);
      const u = demo.users().find((x) => x.uid === uid && x.active);
      profileCache = u ? publicProfile(u) : null;
      return profileCache;
    }
    const user = await new Promise((resolve) => {
      const stop = fb.auth.onAuthStateChanged((u) => {
        stop();
        resolve(u);
      });
    });
    if (!user) return (profileCache = null);
    try {
      const snap = await fb.db.collection("users").doc(user.uid).get();
      profileCache =
        snap.exists && snap.data().active
          ? publicProfile(Object.assign({ uid: user.uid, email: user.email }, snap.data()))
          : null;
    } catch (err) {
      profileCache = null;
    }
    return profileCache;
  }

  /* ---------- Đơn hàng ---------- */
  async function addOrder(order) {
    await ready();
    const me = await getProfile();
    if (!me) throw new Error("Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.");
    const now = new Date();
    const data = {
      items: order.items,
      total: order.total,
      note: order.note || "",
      staffUid: me.uid,
      staffName: me.name,
      dateKey: dateKey(now),
      createdAtMs: now.getTime(),
      status: "done",
    };
    if (DEMO) {
      const orders = demo.get("orders", []);
      data.id = "d" + now.getTime();
      orders.push(data);
      demo.set("orders", orders);
      return data;
    }
    try {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      const ref = await fb.db.collection("orders").add(data);
      data.id = ref.id;
      return data;
    } catch (err) {
      throw friendlyError(err);
    }
  }

  // Đơn của các ngày (mảng "YYYY-MM-DD"). mine = chỉ đơn của người đang đăng nhập
  async function getOrders(dateKeys, mine) {
    await ready();
    const me = await getProfile();
    let orders;
    if (DEMO) {
      orders = demo.get("orders", []).filter(
        (o) => dateKeys.includes(o.dateKey) && (!mine || o.staffUid === me.uid)
      );
    } else {
      try {
        let q = fb.db.collection("orders");
        q = dateKeys.length === 1 ? q.where("dateKey", "==", dateKeys[0]) : q.where("dateKey", "in", dateKeys);
        if (mine) q = q.where("staffUid", "==", me.uid);
        const snap = await q.get();
        orders = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      } catch (err) {
        throw friendlyError(err);
      }
    }
    return orders.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }

  async function setOrderStatus(id, status) {
    await ready();
    if (DEMO) {
      const orders = demo.get("orders", []);
      const o = orders.find((x) => x.id === id);
      if (o) o.status = status;
      return demo.set("orders", orders);
    }
    try {
      await fb.db.collection("orders").doc(id).update({ status: status });
    } catch (err) {
      throw friendlyError(err);
    }
  }

  /* ---------- Nhân viên ---------- */
  async function listUsers() {
    await ready();
    if (DEMO) return demo.users().map(publicProfile);
    try {
      const snap = await fb.db.collection("users").get();
      return snap.docs.map((d) => publicProfile(Object.assign({ uid: d.id }, d.data())));
    } catch (err) {
      throw friendlyError(err);
    }
  }

  /* Tạo tài khoản nhân viên:
     1. Tạo tài khoản đăng nhập trong Firebase Authentication
     2. Ghi hồ sơ (tên, vai trò) vào Firestore → users/<UID>
     3. Đăng nhập thử bằng email + mật khẩu vừa tạo để chắc chắn nhân viên vào được
     Trả về { email, password } để chủ quán gửi cho nhân viên. */
  async function createStaff(info) {
    await ready();
    const email = String(info.email).trim().toLowerCase();
    const password = String(info.password).trim(); // bỏ dấu cách thừa ở đầu/cuối
    const name = String(info.name).trim();
    if (password.length < 6) throw new Error("Mật khẩu cần ít nhất 6 ký tự.");

    if (DEMO) {
      const users = demo.users();
      if (users.some((u) => u.email === email)) throw new Error("Email này đã có tài khoản.");
      users.push({ uid: "demo-" + Date.now(), email: email, password: password, name: name, role: "staff", active: true });
      demo.set("users", users);
      return { email: email, password: password };
    }

    // Dùng một "app phụ" để tạo tài khoản mà chủ quán không bị đăng xuất
    const secondary =
      firebase.apps.find((a) => a.name === "tao-nhan-vien") || firebase.initializeApp(FIREBASE_CONFIG, "tao-nhan-vien");
    const sAuth = secondary.auth();
    let uid;

    try {
      // Bước 1: tạo tài khoản đăng nhập
      try {
        uid = (await sAuth.createUserWithEmailAndPassword(email, password)).user.uid;
      } catch (err) {
        if (err.code !== "auth/email-already-in-use") throw err;
        // Email đã có trong Authentication (VD: lần trước tạo dở) → nếu đúng mật khẩu thì nối lại
        try {
          uid = (await sAuth.signInWithEmailAndPassword(email, password)).user.uid;
        } catch (e2) {
          throw new Error(
            "Email này đã có tài khoản trên Firebase nhưng với mật khẩu khác. " +
              "Bấm “Đặt lại mật khẩu” ở dòng nhân viên đó, hoặc xóa tài khoản trong Firebase Console → Authentication → Users rồi tạo lại."
          );
        }
      }

      // Bước 2: ghi hồ sơ nhân viên; xóa hồ sơ cũ trùng email (của tài khoản đã bị xóa)
      const batch = fb.db.batch();
      const old = await fb.db.collection("users").where("email", "==", email).get();
      old.docs.forEach((d) => {
        if (d.id !== uid && d.data().role !== "admin") batch.delete(d.ref);
      });
      batch.set(fb.db.collection("users").doc(uid), { email: email, name: name, role: "staff", active: true });
      await batch.commit();

      // Bước 3: đăng nhập thử
      await sAuth.signOut();
      await sAuth.signInWithEmailAndPassword(email, password);
      return { email: email, password: password };
    } catch (err) {
      throw err.code ? friendlyError(err) : err;
    } finally {
      try {
        await sAuth.signOut();
      } catch (e) {
        /* bỏ qua */
      }
    }
  }

  // Gửi email để đặt lại mật khẩu (chỉ khi đã kết nối Firebase)
  async function sendPasswordReset(email) {
    await ready();
    email = String(email).trim().toLowerCase();
    if (DEMO) throw new Error("Chức năng này chỉ dùng được khi đã kết nối Firebase.");
    try {
      fb.auth.languageCode = "vi";
      await fb.auth.sendPasswordResetEmail(email);
    } catch (err) {
      // Không báo "email không tồn tại" để tránh lộ danh sách tài khoản
      if (err.code === "auth/user-not-found") return;
      throw friendlyError(err);
    }
  }

  async function setUserActive(uid, active) {
    await ready();
    if (DEMO) {
      const users = demo.users();
      const u = users.find((x) => x.uid === uid);
      if (u) u.active = active;
      return demo.set("users", users);
    }
    try {
      await fb.db.collection("users").doc(uid).update({ active: active });
    } catch (err) {
      throw friendlyError(err);
    }
  }


  /* =========================================================
     XÓA NHÂN VIÊN
     - Luôn xóa hồ sơ trong Firestore → nhân viên mất quyền ngay, không đăng nhập được nữa.
     - Nếu biết mật khẩu: xóa hẳn tài khoản trong Firebase Authentication.
       (Không có mật khẩu thì web không có quyền xóa tài khoản của người khác;
        muốn tự động hoàn toàn cần Cloud Functions + gói Blaze.)
     Lịch sử đơn hàng và giờ làm vẫn được giữ.
     ========================================================= */
  async function deleteStaff(user, password) {
    await ready();
    password = String(password || "").trim();
    if (DEMO) {
      demo.set("users", demo.users().filter((u) => u.uid !== user.uid));
      return { authDeleted: true };
    }
    let authDeleted = false;
    if (password) {
      const secondary =
        firebase.apps.find((a) => a.name === "tao-nhan-vien") || firebase.initializeApp(FIREBASE_CONFIG, "tao-nhan-vien");
      const sAuth = secondary.auth();
      try {
        const cred = await sAuth.signInWithEmailAndPassword(user.email, password);
        await cred.user.delete();
        authDeleted = true;
      } catch (err) {
        if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
          throw new Error("Mật khẩu nhân viên không đúng. Để trống ô mật khẩu nếu bạn không biết.");
        }
        // auth/user-not-found: tài khoản đã bị xóa trước đó → coi như đã xóa
        if (err.code === "auth/user-not-found") authDeleted = true;
        else throw friendlyError(err);
      } finally {
        try { await sAuth.signOut(); } catch (e) { /* bỏ qua */ }
      }
    }
    try {
      await fb.db.collection("users").doc(user.uid).delete();
    } catch (err) {
      throw friendlyError(err);
    }
    return { authDeleted: authDeleted };
  }

  function authConsoleUrl() {
    return DEMO
      ? ""
      : `https://console.firebase.google.com/project/${FIREBASE_CONFIG.projectId}/authentication/users`;
  }

  async function setHourlyRate(uid, rate) {
    await ready();
    rate = Math.max(0, Math.round(Number(rate) || 0));
    if (DEMO) {
      const users = demo.users();
      const u = users.find((x) => x.uid === uid);
      if (u) u.hourlyRate = rate;
      return demo.set("users", users);
    }
    try {
      await fb.db.collection("users").doc(uid).update({ hourlyRate: rate });
    } catch (err) {
      throw friendlyError(err);
    }
  }

  /* =========================================================
     CHẤM CÔNG (ca làm) — collection "shifts"
     { staffUid, staffName, start, end (null = đang trong ca), weekKey, note }
     weekKey = ngày Thứ Hai của tuần chứa giờ bắt đầu, VD "2026-11-30"
     ========================================================= */
  function weekKey(d) {
    d = new Date(d || Date.now());
    const day = (d.getDay() + 6) % 7; // Thứ 2 = 0 … CN = 6
    return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - day));
  }

  function shiftHours(s, now) {
    const end = s.end || now || Date.now();
    return Math.max(0, (end - s.start) / 3600000);
  }

  async function getMyOpenShift() {
    await ready();
    const me = await getProfile();
    if (DEMO) return demo.get("shifts", []).find((s) => s.staffUid === me.uid && s.end == null) || null;
    try {
      const snap = await fb.db.collection("shifts").where("staffUid", "==", me.uid).where("end", "==", null).get();
      const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => b.start - a.start);
      return list[0] || null;
    } catch (err) {
      throw friendlyError(err);
    }
  }

  async function clockIn() {
    await ready();
    const me = await getProfile();
    if (!me) throw new Error("Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.");
    if (await getMyOpenShift()) throw new Error("Bạn đang trong ca rồi.");
    const now = Date.now();
    const shift = { staffUid: me.uid, staffName: me.name, start: now, end: null, weekKey: weekKey(now), note: "" };
    return addShiftRaw(shift, true);
  }

  async function clockOut(id) {
    await ready();
    const now = Date.now();
    if (DEMO) {
      const list = demo.get("shifts", []);
      const s = list.find((x) => x.id === id);
      if (s) s.end = now;
      return demo.set("shifts", list);
    }
    try {
      await fb.db.collection("shifts").doc(id).update({ end: now });
    } catch (err) {
      throw clockError(err);
    }
  }

  function clockError(err) {
    const e = friendlyError(err);
    if (err.code === "permission-denied") {
      e.message = "Không chấm công được. Kiểm tra giờ trên điện thoại có đúng không (bật “Đặt giờ tự động”) rồi thử lại.";
    }
    return e;
  }

  async function addShiftRaw(shift, isClock) {
    if (DEMO) {
      const list = demo.get("shifts", []);
      shift.id = "s" + Date.now() + Math.random().toString(36).slice(2, 6);
      list.push(shift);
      demo.set("shifts", list);
      return shift;
    }
    try {
      const data = Object.assign({}, shift);
      delete data.id;
      const ref = await fb.db.collection("shifts").add(data);
      shift.id = ref.id;
      return shift;
    } catch (err) {
      throw isClock ? clockError(err) : friendlyError(err);
    }
  }

  // Ca làm của 1 tuần. mine = chỉ ca của người đang đăng nhập
  async function getShifts(wk, mine) {
    await ready();
    const me = await getProfile();
    let list;
    if (DEMO) {
      list = demo.get("shifts", []).filter((s) => s.weekKey === wk && (!mine || s.staffUid === me.uid));
    } else {
      try {
        let q = fb.db.collection("shifts").where("weekKey", "==", wk);
        if (mine) q = q.where("staffUid", "==", me.uid);
        const snap = await q.get();
        list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      } catch (err) {
        throw friendlyError(err);
      }
    }
    return list.sort((a, b) => a.start - b.start);
  }

  // Chủ quán thêm/sửa ca (VD: nhân viên quên chấm công)
  async function saveShift(shift) {
    await ready();
    if (!(shift.start > 0)) throw new Error("Giờ vào ca không hợp lệ.");
    if (shift.end != null && shift.end <= shift.start) throw new Error("Giờ ra ca phải sau giờ vào ca.");
    if (shift.end != null && shift.end - shift.start > 24 * 3600000) throw new Error("Một ca không được dài quá 24 giờ.");
    shift.weekKey = weekKey(shift.start);
    if (!shift.id) return addShiftRaw(shift, false);
    if (DEMO) {
      const list = demo.get("shifts", []);
      const i = list.findIndex((x) => x.id === shift.id);
      if (i >= 0) list[i] = shift;
      return demo.set("shifts", list);
    }
    try {
      const data = Object.assign({}, shift);
      delete data.id;
      await fb.db.collection("shifts").doc(shift.id).set(data);
    } catch (err) {
      throw friendlyError(err);
    }
  }

  async function deleteShift(id) {
    await ready();
    if (DEMO) return demo.set("shifts", demo.get("shifts", []).filter((s) => s.id !== id));
    try {
      await fb.db.collection("shifts").doc(id).delete();
    } catch (err) {
      throw friendlyError(err);
    }
  }

  /* =========================================================
     BẢNG LƯƠNG — collection "payroll", mỗi nhân viên mỗi tuần 1 dòng
     id = "<weekKey>_<uid>": { weekKey, staffUid, staffName, rate, hours, bonus, deduction, note, total, paid }
     ========================================================= */
  async function getPayroll(wk) {
    await ready();
    if (DEMO) return demo.get("payroll", []).filter((p) => p.weekKey === wk);
    try {
      const snap = await fb.db.collection("payroll").where("weekKey", "==", wk).get();
      return snap.docs.map((d) => d.data());
    } catch (err) {
      throw friendlyError(err);
    }
  }

  async function savePayroll(rec) {
    await ready();
    const id = rec.weekKey + "_" + rec.staffUid;
    if (DEMO) {
      const list = demo.get("payroll", []).filter((p) => !(p.weekKey === rec.weekKey && p.staffUid === rec.staffUid));
      list.push(rec);
      return demo.set("payroll", list);
    }
    try {
      await fb.db.collection("payroll").doc(id).set(rec);
    } catch (err) {
      throw friendlyError(err);
    }
  }

  return {
    isDemo: DEMO,
    dateKey: dateKey,
    loadPublic: loadPublic,
    applyPublic: applyPublic,
    saveShop: saveShop,
    saveItem: saveItem,
    deleteItem: deleteItem,
    seedDefaults: seedDefaults,
    getRecipes: getRecipes,
    saveRecipe: saveRecipe,
    login: login,
    logout: logout,
    getProfile: getProfile,
    addOrder: addOrder,
    getOrders: getOrders,
    setOrderStatus: setOrderStatus,
    listUsers: listUsers,
    createStaff: createStaff,
    sendPasswordReset: sendPasswordReset,
    setUserActive: setUserActive,
    deleteStaff: deleteStaff,
    authConsoleUrl: authConsoleUrl,
    setHourlyRate: setHourlyRate,
    weekKey: weekKey,
    shiftHours: shiftHours,
    getMyOpenShift: getMyOpenShift,
    clockIn: clockIn,
    clockOut: clockOut,
    getShifts: getShifts,
    saveShift: saveShift,
    deleteShift: deleteShift,
    getPayroll: getPayroll,
    savePayroll: savePayroll,
  };
})();

/* Dùng cho trang nội bộ: chưa đăng nhập (hoặc sai quyền) thì chuyển về trang đăng nhập */
async function requireRole(roles) {
  const me = await Store.getProfile();
  if (!me || !roles.includes(me.role)) {
    location.replace("dang-nhap.html");
    return null;
  }
  return me;
}
