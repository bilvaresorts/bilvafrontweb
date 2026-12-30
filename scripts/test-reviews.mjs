/**
 * Runs google-apps-script/Reviews.gs against a small stand-in for Google Sheets.
 * Nothing is sent to Google and nothing is saved.
 *
 *   node scripts/test-reviews.mjs           checks the script
 *   node scripts/test-reviews.mjs --serve   answers on http://localhost:4010 like the
 *                                           real web app, with the secret "local-test"
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import vm from "node:vm";
import { REVIEW_LIMITS, validateReview } from "../src/lib/reviews.ts";

const source = readFileSync(new URL("../google-apps-script/Reviews.gs", import.meta.url), "utf8");

function createScript({ keepsMark = false } = {}) {
  const tabs = {};
  const cache = new Map();
  const properties = new Map();
  let locked = false;

  function makeTab() {
    const cells = [];
    const tab = {
      cells,
      getLastRow: () => cells.length,
      getMaxRows: () => 1000,
      setFrozenRows() {},
      setColumnWidths() {},
      setColumnWidth() {},
      getRange(row, column, rows = 1, columns = 1) {
        const range = {
          getValues: () =>
            Array.from({ length: rows }, (_, r) =>
              Array.from({ length: columns }, (_, c) => cells[row - 1 + r]?.[column - 1 + c] ?? ""),
            ),
          setValues(values) {
            assert.ok(row === 1 || locked, "a row was written without the lock");
            values.forEach((line, r) => {
              cells[row - 1 + r] = line.map((value) => {
                if (typeof value !== "string") return value;
                assert.ok(!/^[=+\-@]/.test(value), "the sheet would run this as a formula");
                return keepsMark ? value : value.replace(/^'/, "");
              });
            });
            return range;
          },
          setFontWeight: () => range,
          setNumberFormats: () => range,
          setDataValidation: () => range,
        };
        return range;
      },
    };
    return tab;
  }

  const rule = { requireValueInList: () => rule, build: () => rule };
  const context = vm.createContext({
    console: { error() {} },
    Logger: { log() {} },
    LockService: {
      getScriptLock: () => ({ waitLock: () => (locked = true), releaseLock: () => (locked = false) }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => properties.get(key) ?? null,
        setProperty: (key, value) => properties.set(key, value),
      }),
    },
    CacheService: {
      getScriptCache: () => ({ get: (key) => cache.get(key) ?? null, put: (key, value) => cache.set(key, value) }),
    },
    Utilities: { getUuid: randomUUID },
    SpreadsheetApp: {
      flush() {},
      newDataValidation: () => rule,
      getActiveSpreadsheet: () => ({
        getSheetByName: (name) => tabs[name] ?? null,
        insertSheet: (name) => (tabs[name] = makeTab()),
        setSpreadsheetTimeZone() {},
      }),
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (text) => ({ text, setMimeType: () => ({ text }) }),
    },
  });
  vm.runInContext(source, context);
  properties.set("REVIEWS_SECRET", "local-test");
  context.setup();
  return {
    properties,
    wait: (hours) => vm.runInContext(`{ const at = Date.now() + ${hours} * 3600000; Date.now = () => at; }`, context),
    rows: tabs.Reviews.cells,
    limits: vm.runInContext("LIMITS", context),
    get: () => JSON.parse(context.doGet().text),
    postRaw: (contents) => JSON.parse(context.doPost({ postData: { contents } }).text),
    post(review) {
      return this.postRaw(JSON.stringify({ secret: "local-test", visitor: "", ...review }));
    },
  };
}

function check() {
  const good = { name: "Test Person", rating: 5, text: "A test review, long enough." };
  const code = (reply) => reply.code ?? reply.status;

  // Empty sheet: no rating is made up.
  let script = createScript();
  assert.deepEqual(script.get().summary, { total: 0, average: null, counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, reviews: [] });

  // The website and the script agree on the limits.
  assert.deepEqual({ ...script.limits }, REVIEW_LIMITS);

  // Refused, by the script and, where the form can judge it, by the website too.
  const refused = [
    { ...good, name: "" },
    { ...good, name: "A" },
    { ...good, name: "x".repeat(61) },
    { ...good, text: "   " },
    { ...good, text: "Too short" },
    { ...good, text: "x".repeat(1001) },
    { ...good, text: "Buy now at https://example.com today" },
    ...[0, 6, 4.5, -1, NaN].map((rating) => ({ ...good, rating })),
  ];
  for (const review of refused) {
    assert.equal(code(script.post(review)), "invalid", JSON.stringify(review).slice(0, 80));
    assert.ok(Object.keys(validateReview(review)).length);
  }
  assert.equal(code(script.post({ ...good, rating: "5" })), "invalid");
  assert.equal(code(script.post({ ...good, secret: "wrong" })), "unauthorized");
  assert.equal(code(script.postRaw("not json")), "failed");
  assert.equal(script.rows.length, 1);

  // Saved, published, and saved once even when it is sent twice.
  const first = script.post(good);
  assert.equal(first.published, true);
  assert.equal(first.summary.total, 1);
  assert.equal(script.post(good).summary.total, 1);
  assert.equal(script.rows.length, 2);
  assert.equal(script.rows[1][5], "Published");

  // Formulas and HTML stay harmless text, however the sheet treats the leading mark.
  for (const keepsMark of [false, true]) {
    const sheet = createScript({ keepsMark });
    for (const text of ['=IMPORTXML("x","y") test', "+1 would stay again", "'Quoted' from the start", "<script>alert(1)</script>"]) {
      assert.equal(sheet.post({ ...good, text }).summary.reviews[0].text, text);
    }
  }

  // The example from the brief: 100 reviews make 4.6. Newest first, and at most 100 are listed.
  script = createScript();
  [[5, 75], [4, 15], [3, 7], [2, 2], [1, 1]].forEach(([rating, count]) => {
    for (let i = 0; i < count; i++) {
      script.rows.push([`${rating}-${i}`, "Test", rating, "Test text", new Date(2027, 0, 1, 0, script.rows.length), "Published"]);
    }
  });
  script.rows.push(["p", "Hidden", 1, "Pending text", new Date(), "Pending"]);
  script.rows.push(["r", "Hidden", 1, "Rejected text", new Date(), "Rejected"]);
  script.rows.push(["b", "Hidden", "", "No rating", new Date(), "Published"]);
  const { summary } = script.get();
  assert.equal(summary.total, 100);
  assert.equal(summary.average, 4.6);
  assert.deepEqual(summary.counts, { 1: 1, 2: 2, 3: 7, 4: 15, 5: 75 });
  assert.equal(summary.reviews[0].id, "1-0");
  assert.ok(!JSON.stringify(summary).includes("Hidden"));
  script.rows.push(["n", "Newest", 5, "Newest text", new Date(2028, 0, 1), "Published"]);
  assert.equal(script.get().summary.total, 101);
  assert.equal(script.get().summary.reviews.length, 100);

  // Moderation on: saved, not shown. A misspelt setting also holds reviews back.
  for (const setting of ["Pending", "Publishd"]) {
    script = createScript();
    script.properties.set("NEW_REVIEW_STATUS", setting);
    const held = script.post(good);
    assert.equal(held.published, false);
    assert.equal(held.summary.total, 0);
    assert.equal(script.rows[1][5], "Pending");
  }

  // Five an hour from one visitor. Their refused reviews do not count against others.
  script = createScript();
  const send = (n, visitor) => script.post({ ...good, text: `Test review number ${n}`, visitor });
  for (let i = 0; i < 5; i++) assert.equal(code(send(i, "visitor-a")), "success");
  for (let i = 5; i < 50; i++) assert.equal(code(send(i, "visitor-a")), "busy");
  // After thirty in an hour, reviews are saved but wait. After two hundred they are refused.
  for (let i = 50; i < 75; i++) assert.equal(send(i, "").published, true);
  assert.equal(send(75, "visitor-b").published, false);
  assert.equal(script.rows.at(-1)[5], "Pending");
  for (let i = 76; i < 245; i++) assert.equal(code(send(i, "")), "success");
  assert.equal(code(send(245, "")), "busy");
  // The next hour starts again from nothing.
  script.wait(1);
  assert.equal(send(246, "visitor-a").published, true);

  // The same words from someone else, days later, are a new review.
  script = createScript();
  script.post(good);
  script.wait(25);
  assert.equal(script.post(good).summary.total, 2);

  // Moved columns stop the script instead of showing the wrong one.
  script.rows[0][1] = "Something else";
  assert.equal(code(script.get()), "failed");

  console.log("Reviews.gs: all checks passed.");
}

function serve() {
  const script = createScript();
  const replies = new Map();
  createServer(async (request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    // Google answers /exec with a redirect to another address that holds the reply.
    if (pathname === "/exec") {
      let body = "";
      for await (const part of request) body += part;
      const id = randomUUID();
      replies.set(id, JSON.stringify(request.method === "POST" ? script.postRaw(body) : script.get()));
      response.writeHead(302, { Location: `/echo/${id}` }).end();
      return;
    }
    const reply = request.method === "GET" && replies.get(pathname.slice(6));
    if (reply) response.writeHead(200, { "Content-Type": "application/json" }).end(reply);
    else response.writeHead(405).end("<html>Not allowed</html>");
  }).listen(4010, "127.0.0.1", () => console.log("Stand-in for Google Sheets: http://localhost:4010/exec"));
}

if (process.argv.includes("--serve")) serve();
else check();
