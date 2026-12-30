/**
 * Bilva Resorts: website reviews in Google Sheets.
 *
 * This belongs to its own Google Sheet, separate from the leads sheet, because
 * what it reads out is public and the leads are private. Paste this whole file
 * into that sheet's Apps Script editor (Extensions > Apps Script), run "setup"
 * once, then deploy it as a web app. The steps are in REVIEWS-SETUP.md.
 *
 *   GET   gives the published reviews, the average and the count per star.
 *   POST  adds one review. Only the website's server can do this: every request
 *         must carry the secret key that "setup" makes.
 *
 * Two settings live in Project Settings > Script Properties, where a change
 * works at once, with no new deployment:
 *
 *   NEW_REVIEW_STATUS  Published: a new review shows on the website at once.
 *                      Pending: it waits until someone sets its Status to Published.
 *   REVIEWS_SECRET     the key shared with the website's server. Keep it private.
 */

var TAB = "Reviews";
var COLUMNS = ["Review ID", "Reviewer Name", "Rating", "Review Text", "Submission Date", "Status"];
var STATUSES = ["Published", "Pending", "Rejected"];
var FORMATS = ["@", "@", "0", "@", "dd mmm yyyy, hh:mm:ss", "@"];

/** The same limits are in src/lib/reviews.ts. Change both together. */
var LIMITS = { nameMin: 2, nameMax: 60, textMin: 10, textMax: 1000 };

/**
 * Spam limits for each hour. Guests at the resort share one internet address, so
 * the first is not too tight. After the second, reviews are still saved, but wait
 * as Pending. After the third they are refused.
 */
var PER_VISITOR = 5;
var PUBLISHED_AT_ONCE = 30;
var SAVED_AT_MOST = 200;

// shortcut: only the newest 100 reviews are sent to the website (the average and the
// counts still use all of them); send them in pages when people want to read further back.
var MOST_LISTED = 100;

/**
 * Run this once from the editor (choose "setup" in the toolbar, then Run). It
 * makes the Reviews tab and the secret key. Running it again changes nothing.
 */
function setup() {
  var properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty("REVIEWS_SECRET")) {
    properties.setProperty("REVIEWS_SECRET", (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""));
  }
  if (!properties.getProperty("NEW_REVIEW_STATUS")) properties.setProperty("NEW_REVIEW_STATUS", "Published");
  sheet_();
  Logger.log("Ready. REVIEWS_SECRET is in Project Settings > Script Properties.");
}

/** The published reviews. Open the web app URL in a browser to check that the deployment is live. */
function doGet() {
  try {
    return reply_({ status: "success", summary: summary_(sheet_()) });
  } catch (error) {
    console.error(error);
    return reply_({ status: "error", code: "failed" });
  }
}

/** The website's server calls this for every review that is sent. */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var properties = PropertiesService.getScriptProperties();
    var secret = properties.getProperty("REVIEWS_SECRET");
    if (!secret || data.secret !== secret) return reply_({ status: "error", code: "unauthorized" });

    var name = clean_(data.name).replace(/\s+/g, " ");
    var text = clean_(data.text).replace(/\n{3,}/g, "\n\n");
    var rating = data.rating;
    var valid =
      name.length >= LIMITS.nameMin &&
      name.length <= LIMITS.nameMax &&
      text.length >= LIMITS.textMin &&
      text.length <= LIMITS.textMax &&
      [1, 2, 3, 4, 5].indexOf(rating) !== -1 &&
      !/https?:\/\/|www\./i.test(name + " " + text);
    if (!valid) return reply_({ status: "error", code: "invalid" });

    // Two people sending at the same moment take turns, so no row is overwritten.
    lock.waitLock(10000);
    var sheet = sheet_();

    // The same review again within a day is a second try after a lost connection. It is already saved.
    var dayAgo = Date.now() - 24 * 3600000;
    var earlier = rows_(sheet).filter(function (row) {
      return row.name === name && row.text === text && row.rating === rating && row.time > dayAgo;
    })[0];
    if (earlier) return reply_({ status: "success", published: earlier.published, summary: summary_(sheet) });

    // One visitor's refused reviews do not use up everyone else's allowance.
    if (data.visitor && count_(data.visitor) > PER_VISITOR) return reply_({ status: "error", code: "busy" });
    var thisHour = count_("everyone");
    if (thisHour > SAVED_AT_MOST) return reply_({ status: "error", code: "busy" });

    // Anything but "Published" holds the review back, so a typing mistake in the setting never publishes.
    var setting = properties.getProperty("NEW_REVIEW_STATUS") || "Published";
    var published = setting.trim().toLowerCase() === "published" && thisHour <= PUBLISHED_AT_ONCE;
    var at = sheet.getLastRow() + 1;
    if (at > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());
    var range = sheet.getRange(at, 1, 1, COLUMNS.length);
    range.setNumberFormats([FORMATS]);
    range.setValues([
      [Utilities.getUuid(), cell_(name), rating, cell_(text), new Date(), published ? "Published" : "Pending"],
    ]);
    sheet
      .getRange(at, COLUMNS.length)
      .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
    SpreadsheetApp.flush();

    return reply_({ status: "success", published: published, summary: summary_(sheet) });
  } catch (error) {
    console.error(error);
    return reply_({ status: "error", code: "failed" });
  } finally {
    lock.releaseLock();
  }
}

/* ------------------------------------------------------------------ */

/** Everything the website shows. Only published rows count, and nothing else leaves the sheet. */
function summary_(sheet) {
  var counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  var sum = 0;
  var published = rows_(sheet).filter(function (row) {
    return row.published;
  });
  published.forEach(function (row) {
    counts[row.rating]++;
    sum += row.rating;
  });
  published.sort(function (a, b) {
    return b.time - a.time || b.position - a.position;
  });
  return {
    total: published.length,
    average: published.length ? Math.round((sum / published.length) * 10) / 10 : null,
    counts: counts,
    reviews: published.slice(0, MOST_LISTED).map(function (row) {
      return {
        id: row.id,
        name: row.name,
        rating: row.rating,
        text: row.text,
        date: row.time ? new Date(row.time).toISOString() : null,
      };
    }),
  };
}

/** The rows that hold a usable review. A row someone has half filled in by hand is passed over. */
function rows_(sheet) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet
    .getRange(2, 1, last - 1, COLUMNS.length)
    .getValues()
    .map(function (row, index) {
      return {
        position: index,
        id: String(row[0]) || "row-" + (index + 2),
        name: uncell_(row[1]),
        rating: Number(row[2]),
        text: uncell_(row[3]),
        time: row[4] instanceof Date ? row[4].getTime() : 0,
        published: String(row[5]).trim().toLowerCase() === "published",
      };
    })
    .filter(function (row) {
      return row.name && row.text && [1, 2, 3, 4, 5].indexOf(row.rating) !== -1;
    });
}

/** The Reviews tab. Made, with its heading row, the first time it is needed. */
function sheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(TAB);
  if (sheet) {
    // Stop rather than show the wrong column to the public.
    var headings = sheet.getRange(1, 1, 1, COLUMNS.length).getValues()[0];
    if (headings.join("|") !== COLUMNS.join("|")) throw new Error("The headings of the Reviews tab were changed.");
    return sheet;
  }
  // So the date column shows Indian time whoever opens the sheet.
  book.setSpreadsheetTimeZone("Asia/Kolkata");
  sheet = book.insertSheet(TAB);
  sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.setColumnWidths(1, COLUMNS.length, 160);
  sheet.setColumnWidth(4, 480);
  return sheet;
}

/** Adds one to this clock hour's count for the key, and gives the new count. */
function count_(key) {
  var cache = CacheService.getScriptCache();
  var hourKey = key + ":" + Math.floor(Date.now() / 3600000);
  var count = Number(cache.get(hourKey)) + 1;
  cache.put(hourKey, String(count), 3600);
  return count;
}

/** Takes out control characters and invisible direction marks, which can garble the page around them. */
function clean_(value) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, " ")
    .trim();
}

/** A value that begins with = + - @ or ' would be run, or changed, by the sheet. The mark keeps it as text. */
function cell_(text) {
  return /^[=+\-@']/.test(text) ? "'" + text : text;
}

/** The sheet may or may not keep that mark, depending on the cell's format. Visitors never see it. */
function uncell_(value) {
  return String(value).trim().replace(/^'(?=[=+\-@'])/, "");
}

function reply_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
