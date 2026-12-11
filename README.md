# Website quán nước ép

Web tĩnh dùng HTML + CSS + JavaScript, kèm **Firebase** để nhân viên đăng nhập, ghi đơn và để chủ quán xem doanh thu.

## Các trang
| Trang | Ai dùng | Làm gì |
|---|---|---|
| `index.html` | Khách | Trang chủ: banner, món bán chạy, thông tin quán |
| `menu.html` | Khách | Menu, tìm kiếm, lọc theo danh mục |
| `dang-nhap.html` | Nhân viên, chủ quán | Đăng nhập (có link ở chân trang web) |
| `nhan-vien.html` | Nhân viên, chủ quán | Chấm công (Bắt đầu ca / Kết thúc ca), bán hàng: bấm chọn món → Lưu đơn |
| `admin.html` | Chỉ chủ quán | Doanh thu, menu & ảnh, thông tin quán, nhân sự & lương, tài khoản nhân viên |

## Cấu trúc thư mục
```
css/style.css          Giao diện chung (đổi màu ở :root)
css/noi-bo.css         Giao diện trang nội bộ
js/firebase-config.js  ✏️ Dán cấu hình Firebase vào đây
js/shop-info.js        Thông tin quán MẶC ĐỊNH (dùng khi chưa có dữ liệu trên Firebase)
js/menu-data.js        Menu MẶC ĐỊNH + danh mục
js/recipe-data.js      32 công thức mẫu (ly 500ml), dùng ở Quản lý → Công thức
js/store.js            Đọc/ghi dữ liệu (Firebase hoặc chế độ thử)
js/common.js, cart.js, home.js, menu.js       Trang khách
js/noi-bo.js, nhan-vien.js, admin.js, nhan-su.js   Trang nội bộ
firestore.rules        Quy tắc bảo mật, dán vào Firebase
```

## Chế độ thử (chưa cài Firebase)
Khi `js/firebase-config.js` còn trống, web chạy **chế độ thử**: mọi dữ liệu chỉ lưu trên trình duyệt của máy đang mở.
Tài khoản mẫu:
- Chủ quán: `admin@demo.vn` / `123456`
- Nhân viên: `nhanvien@demo.vn` / `123456`

Chế độ này chỉ để tập dùng. **Đừng dùng để bán thật**, vì mỗi máy có dữ liệu riêng.

## Cài Firebase (làm 1 lần, khoảng 15 phút, dùng gói miễn phí Spark)
1. Vào https://console.firebase.google.com → **Add project** → đặt tên (VD: `xanh-mat`).
2. Trong project: bấm biểu tượng **</>** (Web) → đặt tên app → **Register app**.
   Copy phần `firebaseConfig` rồi dán các giá trị vào `js/firebase-config.js`.
3. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**.
4. **Build → Firestore Database → Create database** → chọn vùng `asia-southeast1 (Singapore)` → **Production mode**.
5. Trong Firestore → tab **Rules** → xóa hết, dán toàn bộ nội dung file `firestore.rules` → **Publish**.
6. Tạo tài khoản chủ quán:
   - **Authentication → Users → Add user** → nhập email và mật khẩu của bạn → copy **User UID**.
   - **Firestore → Data → Start collection** → Collection ID: `users` → Document ID: *dán UID vừa copy* → thêm các field:
     - `role` (string) = `admin`
     - `active` (boolean) = `true`
     - `name` (string) = `Chủ quán`
     - `email` (string) = email của bạn
7. Đưa web lên mạng (xem mục dưới), mở `.../dang-nhap.html` rồi đăng nhập.
8. Vào **Quản lý → Menu & ảnh** → bấm **“Đưa dữ liệu mẫu lên Firebase”**, sau đó sửa từng món, giá, ảnh và thông tin quán cho đúng.
9. Vào tab **Nhân viên** để tạo tài khoản cho từng nhân viên.

## Đưa lên mạng (tự động bằng GitHub Pages)
File `.github/workflows/deploy.yml` tự đăng web mỗi khi push lên nhánh `main`.
Làm 1 lần:
1. Repo GitHub → **Settings → Pages → Source: GitHub Actions**.
2. Firebase Console → **Authentication → Settings → Authorized domains → Add domain** → `<tên-github>.github.io`
   (thiếu bước này thì trang đăng nhập báo lỗi).
3. Xem tiến trình ở tab **Actions**; link web hiện trong job `web` (dạng `https://<tên-github>.github.io/<tên-repo>/`).

Từ đó chỉ cần `git push` là web tự cập nhật sau ~1 phút.
(Sửa menu, giá, ảnh, giờ mở cửa thì **không cần** push, chỉ cần sửa trong trang Quản lý.)

### (Tùy chọn) Tự đẩy `firestore.rules` lên Firebase
1. Firebase Console → ⚙️ Project settings → **Service accounts → Generate new private key** → tải file JSON.
2. Repo GitHub → **Settings → Secrets and variables → Actions → New repository secret**:
   tên `FIREBASE_SERVICE_ACCOUNT`, giá trị = toàn bộ nội dung file JSON. Xong thì xóa file JSON khỏi máy.
3. Từ đó mỗi lần `firestore.rules` thay đổi, workflow tự Publish rules. Chưa thêm secret thì vẫn dán tay như mục dưới.

## Chấm công & tính lương
- Nhân viên bấm **Bắt đầu ca** khi tới quán, **Kết thúc ca** khi về (ở trang Bán hàng).
  Giờ chấm công phải khớp giờ máy chủ Firebase (lệch tối đa 5 phút), nên nhân viên không sửa giờ được.
- Chủ quán vào **Quản lý → Nhân sự & lương**, chọn tuần, nhập **lương/giờ** (nhớ cho các tuần sau), **thưởng**, **trừ/ứng lương** → **Lưu**.
  Tổng lương = giờ làm × lương/giờ + thưởng − trừ. Trả xong thì tích **Đã trả lương**.
- Nhân viên quên chấm công: bấm **Xem ca làm** → **+ Thêm ca** hoặc **Sửa**.

## Xóa nhân viên nghỉ việc
Quản lý → Nhân viên → **Xóa**. Nhân viên mất quyền ngay, lịch sử đơn và giờ làm vẫn giữ.
- Nhập đúng mật khẩu của nhân viên → xóa hẳn khỏi Firebase.
- Không biết mật khẩu → web đưa link Firebase Authentication để bấm xóa nốt (⋮ → Delete account).
  (Muốn web tự xóa hoàn toàn mà không cần mật khẩu phải dùng Cloud Functions, cần gói Blaze trả phí.)

## ⚠️ Mỗi lần nhận bản mới có thay đổi `firestore.rules`
Dán lại toàn bộ file `firestore.rules` vào Firebase → Firestore → Rules → **Publish**.

## Bảo mật cần biết
- Cấu hình Firebase nằm công khai trong web là bình thường. Bảo vệ thật sự nằm ở `firestore.rules`:
  khách chỉ đọc được menu; chỉ nhân viên đang hoạt động mới ghi được đơn; chỉ chủ quán xem được doanh thu và sửa menu.
- Nhân viên nghỉ việc: vào tab Nhân viên → **Khóa**.
- Đơn nhập nhầm: chủ quán bấm **Hủy** trong tab Doanh thu (đơn không bị xóa hẳn, có thể khôi phục).

## Các giai đoạn
- [x] 1. Trang chủ + menu
- [x] Thêm: đăng nhập nhân viên, bán hàng, doanh thu, trang Quản lý
- [x] Thêm: chấm công, tính lương theo tuần, xóa tài khoản nhân viên
- [ ] 2. Chi tiết món, giỏ hàng và đặt món qua Zalo/gọi điện cho khách
- [ ] 3–5. Kiểm tra, hướng dẫn thay thông tin, đưa lên mạng
