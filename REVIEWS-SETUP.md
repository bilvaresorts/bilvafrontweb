# Connect the website's reviews to Google Sheets

Visitors write reviews on the Testimonials page. Each review becomes one row in a
Google Sheet, and the page shows the published rows, the average and the count per
star. This takes about ten minutes and is done once.

How it fits together:

```
visitor's browser  ->  /api/reviews on this website  ->  Google Apps Script  ->  Google Sheet
```

The browser never talks to Google. The website's own server does, so the script's
address and the secret key stay private and browser (CORS) limits do not apply.

**Use a new sheet, not the leads sheet.** The published reviews are public. The leads
are private, so the two are kept in separate sheets with separate scripts.

## 1. Make the sheet

1. Go to https://sheets.google.com with the Google account that should own the reviews.
2. Create a blank spreadsheet and name it **Bilva Resorts Reviews**. Do not add headings.

## 2. Add the script

1. In the sheet, open **Extensions > Apps Script**.
2. Delete everything in the editor.
3. Copy all of `google-apps-script/Reviews.gs` from this project and paste it in.
4. Click the save icon. Name the project **Bilva Reviews**.

## 3. Run setup once

1. In the toolbar, choose **setup** from the function list and click **Run**.
2. Google asks for permission. Click **Review permissions** and choose your account.
3. "Google hasn't verified this app" is normal for a script you added yourself. Click
   **Advanced**, then **Go to Bilva Reviews (unsafe)**, then **Allow**.
4. The sheet now has a **Reviews** tab with six headings.

## 4. Publish it as a web app

1. Click **Deploy > New deployment**, then the gear icon, then **Web app**.
2. Set **Execute as** to **Me**. The script then uses your access to the sheet, so the
   sheet itself stays private.
3. Set **Who has access** to **Anyone**. Not "Anyone with a Google account".
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

To check it, open the URL in a browser. You should see:

```
{"status":"success","summary":{"total":0,"average":null, ...
```

"Anyone" lets the website's server reach the script. Someone who had the address could
read the published reviews, which are public anyway. Adding a review also needs the
secret key.

## 5. Copy the secret key

In Apps Script, open **Project Settings** (the gear on the left) and scroll to **Script
Properties**. Copy the value of `REVIEWS_SECRET`. Do not send it in a chat or put it in
the code. Anyone who can edit the sheet can also see this key, so give edit access only
to people you trust with it. Others can have view access.

## 6. Give both values to the website

| Name | Value |
| --- | --- |
| `REVIEWS_SCRIPT_URL` | the web app URL from step 4 |
| `REVIEWS_SECRET` | the key from step 5 |

**On your computer:** copy `.env.example` to `.env.local`, fill in both, and restart
`npm run dev`.

**On the live site:** in Vercel, open **Project > Settings > Environment Variables**, add
both, mark `REVIEWS_SECRET` as **Sensitive**, then redeploy. Do not put `NEXT_PUBLIC_` in front of either name: that would make
them visible to visitors.

**Recommended on the live site:** in Vercel, open **Firewall** and add a rate limit rule
for the path `/api/reviews`, for example 60 requests a minute from one address. It stops
someone flooding the reviews. If your plan does not offer it, the site's own limits still
apply.

Until both are set, the Testimonials page says the reviews could not be loaded.

## 7. Test it

A review sent from your computer lands in the real sheet. Delete the test rows at the end.

1. Open `/testimonials`. It says "Be the first to share your experience."
2. Click **Write a review**, leave everything empty and submit. Each field shows an error,
   and no row is added.
3. Send a review with 5 stars. The thank-you message appears, there is a new row in the
   sheet, and the review is on the page.
4. Refresh the page, then open it on your phone. The review is still there.
5. Send one with 2 stars. The average shows 3.5, with 2 reviews.
6. In the sheet, change one row's **Status** to Rejected. Wait ten seconds and refresh: it is
   gone and the average has changed.
7. Delete the test rows.

`node scripts/test-reviews.mjs` checks the script's rules without Google. To try the
whole page without Google, run `node scripts/test-reviews.mjs --serve`, then start the
website with `REVIEWS_SCRIPT_URL=http://localhost:4010/exec` and
`REVIEWS_SECRET=local-test`.

## Day to day

- **Take a review down:** set its Status to Rejected. It disappears within about ten seconds.
- **Approve reviews before they show:** in Apps Script, **Project Settings > Script
  Properties**, change `NEW_REVIEW_STATUS` from `Published` to `Pending`. It works at once.
  New reviews then wait until you set their Status to Published.
- **Columns:** do not rename or move the six columns; the page stops showing reviews if
  you do. Notes of your own can go in column G onwards and are never shown.
- **Spam limits:** one visitor can send 5 reviews an hour. After 30 in an hour from
  everyone together, further ones are saved as Pending for you to check, and after 200
  they are refused. Web links are always refused. The numbers are at the top of
  `Reviews.gs`.
- **Changing the script:** after editing it, use **Deploy > Manage deployments > pencil >
  New version > Deploy**. The URL stays the same.
- **Changing the key:** replace `REVIEWS_SECRET` in Script Properties and in Vercel, then
  redeploy the website.

These are reviews left on this website. They are not Google reviews, and nobody checks
who wrote them, so do not describe them as either.

## If something does not work

| What you see | Likely cause | What to do |
| --- | --- | --- |
| "The reviews could not be loaded" | A value from step 6 is missing, the access is not **Anyone**, or a heading was changed | Open the URL in a browser. A sign-in page means the access is wrong. `"status":"error"` means the script failed: see **Executions** in Apps Script |
| Reviews load, but sending says "Your review was not saved" | `REVIEWS_SECRET` is different in the two places | Copy it again and redeploy |
| "We have received several reviews just now" | One internet address, or everyone together, reached a spam limit | Wait an hour, or raise the limit |
| It works on your computer but not on the live site | The values are not set in Vercel, or the site was not redeployed | Do step 6 for the live site |
