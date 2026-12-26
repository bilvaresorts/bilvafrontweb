# Connect the website's forms to Google Sheets

Every form on the Bilva Resorts website sends its details to one Google Sheet. Each
lead becomes one row. This takes about ten minutes and is done once.

Use the Google account that should own the leads, for example the Bilva Resorts
office account. Whoever can open the sheet can see every lead.

## 1. Make the sheet

1. Go to https://sheets.google.com and create a blank spreadsheet.
2. Name it, for example **Bilva Resorts Website Leads**.

You do not need to add any headings. The script makes three tabs, **Villa Sales
Leads**, **Hotel Enquiries** and **Villa Stay Bookings**, with their headings (see
"What lands in the sheet").

## 2. Add the script

1. In the sheet, open **Extensions > Apps Script**. A new tab opens.
2. Delete everything in the editor.
3. Open `google-apps-script/Code.gs` from this project, copy all of it, and paste it in.
4. Click the save icon. Name the project **Bilva Leads** if it asks.

## 3. Run it once to give permission

1. In the toolbar, choose **testRow** from the function list and click **Run**.
2. Google asks for permission. Click **Review permissions** and choose your account.
3. You will see "Google hasn't verified this app". This is normal for a script you
   wrote yourself. Click **Advanced**, then **Go to Bilva Leads (unsafe)**, then **Allow**.
4. Go back to the sheet. There are now three tabs, each with one row named "Test Lead".
   Delete those rows.

## 4. Publish it as a web app

1. In the Apps Script tab, click **Deploy > New deployment**.
2. Click the gear icon beside "Select type" and choose **Web app**.
3. Fill in:
   - **Description:** Bilva website leads
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy**.
5. Copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfy...long code.../exec` and ends in `/exec`.

"Anyone" is needed because website visitors are not signed in to Google. The address
can only add a row. It cannot read the sheet.

To check it, paste the URL into a browser. You should see:

```
{"status":"ok","message":"The Bilva Resorts lead form is connected."}
```

If you see a Google sign-in page instead, "Who has access" is not set to Anyone.

## 5. Give the URL to the website

**Already done for Bilva Resorts.** The web app URL supplied on 8 December 2026 is
written into `src/lib/leads.ts` (`WEB_APP_URL`), so the forms save to the sheet on
your computer and on the live site with nothing more to set. Follow the rest of this
step only if you move to a different sheet or deployment.

The website also reads a setting called `NEXT_PUBLIC_GOOGLE_SCRIPT_URL`. If it is set,
it is used instead of the URL in `src/lib/leads.ts`.

**On your computer:** in the project folder, copy `.env.example` to a new file named
`.env.local` and put the URL after the equals sign:

```
NEXT_PUBLIC_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/AKfy...long code.../exec
```

Then stop `npm run dev` and start it again.

**On the live site:** add the same name and value in your hosting service's
environment variables (on Vercel: Project > Settings > Environment Variables), then
redeploy. The URL is built into the site when it is built, so a redeploy is needed
every time the value changes.

If you would rather not use a setting, replace the URL in `src/lib/leads.ts`
(`WEB_APP_URL`) with the new one.

Because the URL is built in, a form sent from a developer's computer also lands in the
real sheet. Use a name such as "Test" and delete those rows afterwards.

## 6. Test it

1. Open the website and wait a few seconds. The form opens by itself.
2. Enter a name and a 10-digit mobile number and send it.
3. You should see "Thank you" on the site and a new row in the **Villa Sales Leads** tab.

## What lands in the sheet

The leads are split into three tabs. Each tab is made, with its headings, the first
time a lead for it arrives.

| Tab | What goes in it |
| --- | --- |
| **Villa Sales Leads** | Buying a villa, investment, rental income, site visits, general enquiries, and every popup button |
| **Hotel Enquiries** | Anyone asking about the hotel: the Hotel page form, or "Hotel" chosen on any full form |
| **Villa Stay Bookings** | Anyone asking to stay in a villa: the Booking page form, or "Villa stay" chosen on any full form |

What the visitor picks under "I am enquiring about" decides the tab. Popups have no
such choice, so they go to Villa Sales Leads.

The columns of each tab:

| Villa Sales Leads | Hotel Enquiries | Villa Stay Bookings |
| --- | --- | --- |
| Date & time (IST) | Date & time (IST) | Date & time (IST) |
| Name | Name | Name |
| Phone | Phone | Phone |
| Email | Email | Email |
| Source | Source | Source |
| Interest | When to stay | Check-in |
| Budget | Guests | Check-out |
| Site visit date | Message | Guests |
| Message | Page URL | Message |
| Page URL | | Page URL |

- **Date & time (IST):** when the lead arrived, in Indian time.
- **Phone:** ten digits, without +91.
- **Source:** which form or button the lead came from (see below).
- **Interest:** what they chose under "I am enquiring about": villa purchase,
  investment, rental income, site visit or general enquiry. Empty for popups.
- **Message:** what the visitor typed. For popup buttons, what they asked for, such as
  "Please send me the price list". If a form sends a detail that has no column in its
  tab, for example a stay date sent with a villa purchase enquiry, it is added to the
  end of the message, so nothing is lost.
- **Page URL:** the page they were on.

The popup form asks only name, phone and email, so its rows leave the detail columns
empty.

The consent tick on the long forms is not a column: those forms cannot be sent
without it, so every row from them was ticked.

The **Leads** tab made by earlier versions of the script is no longer used. Move any
real leads out of it, then delete it.

The **Source** column tells you what the visitor clicked:

| Source | Where it comes from |
| --- | --- |
| Auto Entry Popup | The form that opens by itself 3.5 seconds after someone arrives |
| Header Enquire Button | "Enquire now" in the header and the phone menu |
| Mobile Bar Enquire Button | "Enquire now" in the bar fixed to the bottom of the screen on phones |
| Price Unlock CTA | "Unlock price list" and "Unlock cost sheet" buttons |
| Floor Plan / Master Plan Curiosity | "Request floor plan" and "View master plan" on the Villas page |
| Master Plan & Brochure Request | "View master plan" on the Home page |
| Site Visit Booking | "Request site visit" buttons |
| Rental Programme Terms | "Get rental terms" on the Invest page |
| ROI Calculator Estimate | "Send me this estimate" in the calculator. The message holds their figures |
| Villa Naming Request | "Personalise your villa". The message holds the chosen name |
| FAQ Question | "Ask a question" on the FAQ page |
| Guest Review | The review buttons on the Testimonials page |
| General Enquiry | "Enquire now" buttons on the About page |
| Home Page Enquiry Form | The full form on the Home page |
| Villas Page Enquiry Form | The full form on the Villas page |
| Investment Page Enquiry Form | The full form on the Invest page |
| Contact Page Form | The form on the Contact page |
| Villa Stay Booking Request | The form on the Booking page |
| Hotel Interest Form | The form on the Hotel page |

To change the wording of a popup or its Source label, edit `src/lib/lead-presets.ts`.

## Changing the script later

If you edit `Code.gs` in Apps Script, the live web app keeps running the old version
until you publish the new one:

1. **Deploy > Manage deployments**.
2. Click the pencil icon on the existing deployment.
3. Under **Version**, choose **New version**, then click **Deploy**.

The URL stays the same. Do not use "New deployment" for this: it creates a second
URL, and the website would still be sending to the first.

The script finds each column by its heading, so a column moved by hand still gets the
right value. If a heading is missing from a tab, it adds it at the end of the heading
row. To get a tab back in the order above, rename or delete it; the script makes a new
one with the next lead.

## If leads do not arrive

| What you see | Likely cause | What to do |
| --- | --- | --- |
| The site says "We could not send your details" | "Who has access" is not Anyone, or the URL is wrong | Open the URL in a browser. If it shows a sign-in page, edit the deployment and set access to Anyone. Check the URL ends in `/exec`, not `/dev` |
| The site says "Thank you" with a "Test mode" note | The URL was removed from `src/lib/leads.ts` and no setting replaces it | Do step 5, then restart `npm run dev` |
| It works on your computer but not on the live site | The live site has not been redeployed since the URL was added, or a `NEXT_PUBLIC_GOOGLE_SCRIPT_URL` setting on the hosting service holds an old URL | Redeploy. Remove or correct the setting |
| You changed the script and nothing changed | The new version was not published | See "Changing the script later" |
| Rows are missing | Someone filtered or sorted the sheet | Remove filters. Check **Executions** in the Apps Script sidebar for errors |

## Good to know

- The phone field accepts Indian mobile numbers only: ten digits starting with 6, 7,
  8 or 9. A visitor may type +91, a leading 0, spaces or dashes; the sheet always
  gets the ten digits. Overseas numbers are refused. To allow them, change
  `isIndianMobile` in `src/lib/leads.ts` and the matching check in `Code.gs`.
- The popup opens by itself once per visit. It does not open on the Contact page
  (which is already a form) or on the Privacy Policy and Terms pages.
- Keep the sheet private. Share it only with the people who follow up on leads.
