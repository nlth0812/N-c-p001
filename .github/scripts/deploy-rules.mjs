// Đẩy firestore.rules lên Firebase bằng Firebase Rules API (không cần firebase-tools).
// Chỉ cần quyền "Firebase Rules Admin" — khóa firebase-adminsdk mặc định đã có.
// Dùng: GOOGLE_APPLICATION_CREDENTIALS=sa.json node deploy-rules.mjs firestore.rules
import { readFileSync } from "node:fs";
import { GoogleAuth } from "google-auth-library";

const rulesFile = process.argv[2] || "firestore.rules";
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;

let projectId;
try {
  projectId = JSON.parse(readFileSync(keyFile, "utf8")).project_id;
} catch {
  console.error("❌ Secret FIREBASE_SERVICE_ACCOUNT không phải JSON hợp lệ. Hãy copy TOÀN BỘ file .json (từ { đến }).");
  process.exit(1);
}

const auth = new GoogleAuth({ keyFile, scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
const client = await auth.getClient();
const base = `https://firebaserules.googleapis.com/v1/projects/${projectId}`;
const releaseName = `projects/${projectId}/releases/cloud.firestore`;

async function call(method, url, data) {
  try {
    return (await client.request({ method, url, data })).data;
  } catch (err) {
    const body = err.response ? JSON.stringify(err.response.data, null, 2) : err.message;
    throw new Error(`${method} ${url}\n${body}`);
  }
}

try {
  console.log(`Project: ${projectId}`);
  // 1. Tạo ruleset mới từ file (Firebase kiểm tra cú pháp ở bước này)
  const ruleset = await call("POST", `${base}/rulesets`, {
    source: { files: [{ name: "firestore.rules", content: readFileSync(rulesFile, "utf8") }] },
  });
  console.log(`Đã tạo ruleset: ${ruleset.name}`);

  // 2. Trỏ Firestore sang ruleset mới (chưa có release thì tạo mới)
  const release = { name: releaseName, rulesetName: ruleset.name };
  try {
    await call("PATCH", `https://firebaserules.googleapis.com/v1/${releaseName}`, { release });
  } catch (err) {
    if (!String(err.message).includes("NOT_FOUND")) throw err;
    await call("POST", `${base}/releases`, release);
  }
  console.log("✅ Đã publish firestore.rules lên Firebase.");
} catch (err) {
  console.error("❌ Không đẩy được rules:\n" + err.message);
  if (String(err.message).includes("PERMISSION_DENIED") || String(err.message).includes("403")) {
    console.error(
      "\n→ Khóa thiếu quyền. Vào Google Cloud Console → IAM → tìm email trong khóa (client_email)" +
        " → Edit → Add role: \"Firebase Rules Admin\" → Save, rồi chạy lại."
    );
  }
  process.exit(1);
}
