/**
 * GOOGLE APPS SCRIPT — ĐỒNG BỘ LINK FORM CHO TOÀN BỘ NGƯỜI DÙNG (MIỄN PHÍ)
 * =========================================================================
 * Hướng dẫn cài đặt 1 lần duy nhất (2 phút):
 * 1. Vào https://script.google.com/ -> nhấn "New project" (Dự án mới).
 * 2. Xóa code mặc định, dán toàn bộ đoạn code này vào và nhấn Lưu (Ctrl+S).
 * 3. Nhấn "Deploy" (Triển khai) -> "New deployment" -> chọn loại "Web app".
 *    - Execute as: Me (Tôi)
 *    - Who has access: Anyone (Bất kỳ ai)
 * 4. Nhấn Deploy -> cấp quyền -> copy URL Web App (dạng https://script.google.com/macros/s/.../exec)
 *    và dán vào dòng REMOTE_CONFIG_URL trong file config.js rồi push lên GitHub 1 lần.
 *
 * Sau khi cài xong: mỗi lần GV đổi link Form trên web và bấm "Áp dụng",
 * toàn bộ điện thoại khác khi mở web sẽ tự nhận link mới mà không cần push Git!
 */

var PROP_KEY = "STEM_LAB_FORM_URL";
var ADMIN_PASS = "cntt";

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var saved = PropertiesService.getScriptProperties().getProperty(PROP_KEY) || "";
  return jsonOut({ ok: true, formUrl: saved });
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var data = JSON.parse(raw);
    if ((data.password || "") !== ADMIN_PASS) {
      return jsonOut({ ok: false, error: "Sai mat khau" });
    }
    var url = String(data.formUrl || "").trim();
    if (url.indexOf("http") !== 0) {
      return jsonOut({ ok: false, error: "URL khong hop le" });
    }
    PropertiesService.getScriptProperties().setProperty(PROP_KEY, url);
    return jsonOut({ ok: true, formUrl: url });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
