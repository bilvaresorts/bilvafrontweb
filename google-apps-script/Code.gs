/**
 * Bilva Resorts: website leads to Google Sheets.
 *
 * Paste this whole file into the Apps Script editor of the Google Sheet that
 * should receive the leads (Extensions > Apps Script), then deploy it as a
 * web app. The steps are in GOOGLE-SHEETS-SETUP.md.
 *
 * Every form on the website sends one lead here. Each lead becomes one row,
 * with one column for each detail. A form fills only the columns it asks:
 * the popup form fills name, phone and email; the long forms also fill
 * interest, budget, dates and guests.
 */

/** The tab the leads are written to. It is created the first time a lead arrives. */
var SHEET_NAME = "Leads";
var TIME_ZONE = "Asia/Kolkata";

/**
 * The columns, in order: the heading in the sheet, the field the website sends,
 * and the longest value kept. To rename a column, change its heading here and
 * in the sheet together.
 */
var COLUMNS = [
  { heading: "Date & time (IST)", field: "_time" },
  { heading: "Name", field: "name", longest: 80 },
  { heading: "Phone", field: "phone", longest: 10 },
  { heading: "Email", field: "email", longest: 120 },
  { heading: "Source", field: "source", longest: 80 },
  { heading: "Interest", field: "interest", longest: 80 },
  { heading: "Budget", field: "budget", longest: 80 },
  { heading: "Site visit date", field: "visitDate", longest: 40 },
  { heading: "Check-in", field: "checkIn", longest: 40 },
  { heading: "Check-out", field: "checkOut", longest: 40 },
  { heading: "Guests", field: "guests", longest: 10 },
  { heading: "When to stay", field: "stayPeriod", longest: 80 },
  { heading: "Message", field: "message", longest: 1500 },
  { heading: "Page URL", field: "pageUrl", longest: 300 },
];

/** The website calls this for every form that is sent. */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    // Two people sending at the same moment take turns, so no row is overwritten.
    lock.waitLock(20000);

    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    data.name = text_(data.name, 80);
    data.phone = String(data.phone || "").replace(/\D/g, "");
    data.source = text_(data.source, 80) || "Website";

    if (data.name.length < 2) return reply_({ status: "error", message: "A name is required." });
    if (!/^[6-9]\d{9}$/.test(data.phone)) return reply_({ status: "error", message: "A 10-digit Indian mobile number is required." });

    var sheet = leadsSheet_();
    var positions = columnPositions_(sheet);
    var row = [];
    for (var i = 0; i < positions.width; i++) row.push("");
    COLUMNS.forEach(function (column) {
      var value = column.field === "_time" ? new Date() : text_(data[column.field], column.longest);
      row[positions[column.heading]] = value;
    });
    sheet.appendRow(row);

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
        interest: "Villa purchase",
        budget: "One villa, around ₹1.5 Cr",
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
  var headings = COLUMNS.map(function (column) {
    return column.heading;
  });
  sheet.getRange(1, 1, 1, headings.length).setValues([headings]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.getRange("A:A").setNumberFormat("dd mmm yyyy, hh:mm:ss");
  // Plain text, so a phone number or a date typed by a visitor is kept exactly as sent.
  sheet.getRange(1, 2, sheet.getMaxRows(), headings.length - 1).setNumberFormat("@");
  sheet.setColumnWidths(2, headings.length - 1, 150);
  sheet.setColumnWidth(1, 170);
  sheet.setColumnWidth(positionOf_("Message") + 1, 360);
  sheet.setColumnWidth(positionOf_("Page URL") + 1, 260);
  return sheet;
}

/**
 * Where each heading sits in the sheet. Columns are found by their heading, so
 * a column moved by hand still gets the right value. A heading that is missing,
 * for example in a sheet made by an older version of this script, is added at
 * the end of the heading row.
 */
function columnPositions_(sheet) {
  var width = Math.max(sheet.getLastColumn(), 1);
  var headings = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (value) {
    return String(value).trim();
  });
  var positions = {};
  headings.forEach(function (heading, index) {
    if (heading && positions[heading] === undefined) positions[heading] = index;
  });
  COLUMNS.forEach(function (column) {
    if (positions[column.heading] !== undefined) return;
    var at = headings.length;
    while (at > 0 && !headings[at - 1]) at--;
    headings[at] = column.heading;
    positions[column.heading] = at;
    sheet.getRange(1, at + 1).setValue(column.heading).setFontWeight("bold");
    if (column.field !== "_time") sheet.getRange(1, at + 1, sheet.getMaxRows(), 1).setNumberFormat("@");
  });
  positions.width = headings.length;
  return positions;
}

function positionOf_(heading) {
  for (var i = 0; i < COLUMNS.length; i++) if (COLUMNS[i].heading === heading) return i;
  return -1;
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
    .slice(0, longest || 200);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
