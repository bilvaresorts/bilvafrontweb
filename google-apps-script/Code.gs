/**
 * Bilva Resorts: website leads to Google Sheets.
 *
 * Paste this whole file into the Apps Script editor of the Google Sheet that
 * should receive the leads (Extensions > Apps Script), then deploy it as a
 * web app. The steps are in GOOGLE-SHEETS-SETUP.md.
 *
 * Every form on the website sends one lead here. Each lead becomes one row in
 * one of three tabs, chosen by what the visitor is asking about:
 *
 *   Villa Sales Leads    buying a villa, investment, rental income, site visits,
 *                        general enquiries and every popup button
 *   Hotel Enquiries      the hotel
 *   Villa Stay Bookings  staying in a villa as a guest
 *
 * Each tab has only the columns its leads use.
 */

var TIME_ZONE = "Asia/Kolkata";

/** Every column a tab can have: the field the website sends and the longest value kept. */
var FIELDS = {
  "Date & time (IST)": { field: "_time" },
  Name: { field: "name", longest: 80 },
  Phone: { field: "phone", longest: 10 },
  Email: { field: "email", longest: 120 },
  Source: { field: "source", longest: 80 },
  Interest: { field: "interest", longest: 80 },
  Budget: { field: "budget", longest: 80 },
  "Site visit date": { field: "visitDate", longest: 40 },
  "Check-in": { field: "checkIn", longest: 40 },
  "Check-out": { field: "checkOut", longest: 40 },
  Guests: { field: "guests", longest: 10 },
  "When to stay": { field: "stayPeriod", longest: 80 },
  Message: { field: "message", longest: 1500 },
  "Page URL": { field: "pageUrl", longest: 300 },
};

/**
 * The three tabs and their columns, in order. A tab is created, with its
 * heading row, the first time a lead for it arrives. To rename a tab or a
 * column, change it here and in the sheet together.
 */
var TABS = {
  sales: {
    name: "Villa Sales Leads",
    columns: ["Date & time (IST)", "Name", "Phone", "Email", "Source", "Interest", "Budget", "Site visit date", "Message", "Page URL"],
  },
  hotel: {
    name: "Hotel Enquiries",
    columns: ["Date & time (IST)", "Name", "Phone", "Email", "Source", "When to stay", "Guests", "Message", "Page URL"],
  },
  stay: {
    name: "Villa Stay Bookings",
    columns: ["Date & time (IST)", "Name", "Phone", "Email", "Source", "Check-in", "Check-out", "Guests", "Message", "Page URL"],
  },
};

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

    var tab = tabFor_(data);
    data.message = withLeftovers_(data, tab);
    var sheet = tabSheet_(tab);
    var positions = columnPositions_(sheet, tab);
    var row = [];
    for (var i = 0; i < positions.width; i++) row.push("");
    tab.columns.forEach(function (heading) {
      var column = FIELDS[heading];
      row[positions[heading]] = column.field === "_time" ? new Date() : text_(data[column.field], column.longest);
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
 * Google asks for permission the first time. It then makes the three tabs and
 * adds one test row to each, which you can delete.
 */
function testRow() {
  var leads = [
    { interest: "Villa purchase", budget: "One villa, around ₹1.5 Cr" },
    { interest: "Hotel", stayPeriod: "March 2027", guests: "2" },
    { interest: "Villa stay", checkIn: "2027-01-10", checkOut: "2027-01-12", guests: "4" },
  ];
  leads.forEach(function (lead) {
    lead.name = "Test Lead";
    lead.phone = "9876543210";
    lead.email = "test@example.com";
    lead.source = "Apps Script test";
    lead.message = "This row was added by the testRow function. It can be deleted.";
    lead.pageUrl = "https://example.com/";
    Logger.log(doPost({ postData: { contents: JSON.stringify(lead) } }).getContent());
  });
}

/* ------------------------------------------------------------------ */

/**
 * Which tab a lead belongs in. What the visitor chose under "I am enquiring
 * about" decides first. Popups send no choice, so the form they came from
 * decides. Everything else is a villa sales lead.
 */
function tabFor_(data) {
  var interest = String(data.interest || "").trim().toLowerCase();
  if (interest === "hotel") return TABS.hotel;
  if (interest === "villa stay") return TABS.stay;
  if (interest) return TABS.sales;
  if (data.source === "Hotel Interest Form") return TABS.hotel;
  if (data.source === "Villa Stay Booking Request") return TABS.stay;
  return TABS.sales;
}

/**
 * A detail that has no column in the lead's tab, such as check-in dates sent
 * with a villa purchase enquiry, is added to the end of the message so nothing
 * is lost. Interest is left out: the tab already says it.
 */
function withLeftovers_(data, tab) {
  var parts = [];
  Object.keys(FIELDS).forEach(function (heading) {
    if (heading === "Interest" || tab.columns.indexOf(heading) !== -1) return;
    var value = String(data[FIELDS[heading].field] || "").trim();
    if (value) parts.push(heading + ": " + value);
  });
  var message = String(data.message || "").trim();
  if (!parts.length) return message;
  return (message ? message + " | " : "") + parts.join(" | ");
}

/** A tab. Made, with its heading row, the first time it is needed. */
function tabSheet_(tab) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(tab.name);
  if (sheet) return sheet;

  // So the first column shows Indian time whoever opens the sheet.
  book.setSpreadsheetTimeZone(TIME_ZONE);
  sheet = book.insertSheet(tab.name);
  var headings = tab.columns;
  sheet.getRange(1, 1, 1, headings.length).setValues([headings]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.getRange("A:A").setNumberFormat("dd mmm yyyy, hh:mm:ss");
  // Plain text, so a phone number or a date typed by a visitor is kept exactly as sent.
  sheet.getRange(1, 2, sheet.getMaxRows(), headings.length - 1).setNumberFormat("@");
  sheet.setColumnWidths(2, headings.length - 1, 150);
  sheet.setColumnWidth(1, 170);
  sheet.setColumnWidth(headings.indexOf("Message") + 1, 360);
  sheet.setColumnWidth(headings.indexOf("Page URL") + 1, 260);
  return sheet;
}

/**
 * Where each heading sits in the tab. Columns are found by their heading, so a
 * column moved by hand still gets the right value. A heading that is missing is
 * added at the end of the heading row.
 */
function columnPositions_(sheet, tab) {
  var width = Math.max(sheet.getLastColumn(), 1);
  var headings = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (value) {
    return String(value).trim();
  });
  var positions = {};
  headings.forEach(function (heading, index) {
    if (heading && positions[heading] === undefined) positions[heading] = index;
  });
  tab.columns.forEach(function (heading) {
    if (positions[heading] !== undefined) return;
    var at = headings.length;
    while (at > 0 && !headings[at - 1]) at--;
    headings[at] = heading;
    positions[heading] = at;
    sheet.getRange(1, at + 1).setValue(heading).setFontWeight("bold");
    if (FIELDS[heading].field !== "_time") sheet.getRange(1, at + 1, sheet.getMaxRows(), 1).setNumberFormat("@");
  });
  positions.width = headings.length;
  return positions;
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
