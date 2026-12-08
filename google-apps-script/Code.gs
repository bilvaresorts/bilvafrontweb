/**
 * Bilva Resorts: website leads to Google Sheets.
 *
 * Paste this whole file into the Apps Script editor of the Google Sheet that
 * should receive the leads (Extensions > Apps Script), then deploy it as a
 * web app. The steps are in GOOGLE-SHEETS-SETUP.md.
 *
 * Every form on the website sends one lead here. Each lead becomes one row:
 *   Date & time (IST) | Name | Phone | Email | Source | Message | Page URL
 */

/** The tab the leads are written to. It is created the first time a lead arrives. */
var SHEET_NAME = "Leads";
var HEADERS = ["Date & time (IST)", "Name", "Phone", "Email", "Source", "Message", "Page URL"];
var TIME_ZONE = "Asia/Kolkata";

/** The website calls this for every form that is sent. */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    // Two people sending at the same moment take turns, so no row is overwritten.
    lock.waitLock(20000);

    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var name = text_(data.name, 80);
    var phone = String(data.phone || "").replace(/\D/g, "");

    if (name.length < 2) return reply_({ status: "error", message: "A name is required." });
    if (!/^[6-9]\d{9}$/.test(phone)) return reply_({ status: "error", message: "A 10-digit Indian mobile number is required." });

    leadsSheet_().appendRow([
      new Date(),
      name,
      phone,
      text_(data.email, 120),
      text_(data.source, 80) || "Website",
      text_(data.message, 1500),
      text_(data.pageUrl, 300),
    ]);

    return reply_({ status: "success" });
  } catch (error) {
    console.error(error);
    return reply_({ status: "error", message: "The lead could not be saved." });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignored) {
      // The lock was never taken.
    }
  }
}

/** Open the web app URL in a browser to check that the deployment is live. */
function doGet() {
  return reply_({ status: "ok", message: "The Bilva Resorts lead form is connected." });
}

/**
 * Run this once from the editor (choose "testRow" in the toolbar, then Run).
 * Google asks for permission the first time. It then adds one test row, which
 * you can delete from the sheet.
 */
function testRow() {
  var result = doPost({
    postData: {
      contents: JSON.stringify({
        name: "Test Lead",
        phone: "9876543210",
        email: "test@example.com",
        source: "Apps Script test",
        message: "This row was added by the testRow function. It can be deleted.",
        pageUrl: "https://example.com/",
      }),
    },
  });
  Logger.log(result.getContent());
}

/* ------------------------------------------------------------------ */

/** The Leads tab. Made, with its heading row, the first time it is needed. */
function leadsSheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME);
  if (sheet) return sheet;

  // So the first column shows Indian time whoever opens the sheet.
  book.setSpreadsheetTimeZone(TIME_ZONE);
  sheet = book.insertSheet(SHEET_NAME);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.getRange("A:A").setNumberFormat("dd mmm yyyy, hh:mm:ss");
  // Plain text, so a phone number is never turned into a figure or a date.
  sheet.getRange("B:G").setNumberFormat("@");
  sheet.setColumnWidth(1, 170);
  sheet.setColumnWidth(2, 170);
  sheet.setColumnWidth(3, 120);
  sheet.setColumnWidth(4, 220);
  sheet.setColumnWidth(5, 240);
  sheet.setColumnWidth(6, 420);
  sheet.setColumnWidth(7, 280);
  return sheet;
}

/**
 * Tidies one value before it goes into a cell: trims it, cuts it to a sensible
 * length, and makes sure the sheet treats it as text. Without the last step, a
 * value that begins with = + - or @ would be run by the sheet as a formula.
 */
function text_(value, longest) {
  var text = String(value === undefined || value === null ? "" : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, longest);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
