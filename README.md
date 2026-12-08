# Bilva Resorts website

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and Motion.
Built to the approved PRD. Current state: all pages built; every form sends its lead
to a Google Sheet once the sheet is connected (see `GOOGLE-SHEETS-SETUP.md`);
awaiting content and contact details.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000.

Other commands: `npm run build` for a production build, `npm run lint` for ESLint,
`npx tsc --noEmit` for a type check.

## Where things live

| Path | What it holds |
| --- | --- |
| `src/app/globals.css` | Design tokens: colours, letter-spacing, motion |
| `src/lib/site.ts` | Site settings: contact details, navigation, launch flag, RERA number |
| `src/lib/content.ts` | Home page content, price figures, Nakshatra list, calculator illustration |
| `src/lib/enquiry.ts` | Checks for the long enquiry form |
| `src/lib/leads.ts` | Sends every form to the Google Sheet; phone and email checks |
| `src/lib/lead-presets.ts` | The heading, button text and Source label of each popup |
| `src/components/leads/` | The popup form, the buttons that open it, and the "on request" teaser cards |
| `src/lib/gallery.ts` | Gallery images, captions and categories |
| `src/lib/images.ts` | The reference images and where their files are |
| `src/components/` | Header, footer, form, dropdown, calculator, gallery, map, shared blocks |
| `src/components/Reveal.tsx` | The motion toolkit: reveals, staggered groups, image unveils, parallax |
| `src/components/home/` | The Home sections |
| `src/components/ExpandingPanels.tsx` | Photographs that open on hover or tap |
| `src/components/RevealCards.tsx` | Short points as cards, one open at a time |
| `src/app/*/page.tsx` | One file per page |
| `google-apps-script/Code.gs` | The script that runs in Google Sheets and adds the rows |
| `scripts/make-icon.mjs` | Makes the browser tab icon from the logo (see Logo) |

## Structure

The menu has seven items: Home, Villas, Hotel, Booking, Invest, Location Highlights and
Gallery. About, Testimonials, FAQ and Contact are in the footer.

The Home hero (`src/components/home/HomeHero.tsx`) carries one headline and three
panels: Villas, Hotel and Booking. Each panel links to its page, and pointing at one
fades the hero photograph to that offer. Nothing below the hero repeats the three as
cards: the villa is shown as five rooms, then its price, then "How it works" (eight
numbered steps: "Buy a villa", "Lease it back", "Rent it out", "Get monthly income" and
four more), and the hotel and villa stays are shown as a pair to compare.

Every page opens on a bright photograph. The hero is shaded only along the bottom and
lightly on the text side, so the picture stays bright; keep new hero photographs to
daytime shots. The header is clear at the top of a page, lightly frosted while the hero
scrolls beneath it, and black once the hero has passed. A hero marks itself with
`data-hero` so the header knows where it ends.

Each topic is told in full on one page. Other pages link to it and do not repeat it.

| Topic | Told in full on |
| --- | --- |
| The villa: price, what is included, rooms, plans, amenities, naming | Villas |
| The money: costs, purchase steps, rental programme, calculator | Invest |
| Staying in a villa as a guest | Booking |
| The hotel | Hotel |
| The map, nearby places, connectivity, why Gokarna | Location Highlights |
| Pictures | Gallery |

Villas and Invest used to be three pages each. The old addresses redirect to the
matching part of the single page (see `redirects` in `next.config.ts`).

The full enquiry form sits on Home, Villas, Invest, Booking, Hotel and Contact. Every
other page ends with the slim `NextStep` band (`src/components/blocks.tsx`), whose
button opens the popup form with a heading that matches the page.

## Interactive components

The site is designed for phones first, and copy is kept to a line or two per point.
Two components carry detail that would otherwise be paragraphs:

- `ExpandingPanels` shows a set of photographs, each with a title and a line. From
  tablet width up they sit in a row with one open and the rest as slim strips, and open
  on hover, click or keyboard focus. Used for the rooms on Home and Villas, and for the
  hotel and villa stays on Home.
- `RevealCards` shows short points as cards, with one open (dark) at a time from
  tablet width up. Used for "Why own" on Invest and "Why Gokarna" on Location Highlights.
On phones none of these move or need a tap: every photograph, card and line is shown
in full, one under another. This was asked for by Bilva Resorts on 25 November 2026;
keep it when adding new components. From tablet width up, one item is always open, so
there is never an empty state, and everything works without a mouse.

The ownership points (`ownershipPoints` in `src/lib/content.ts`) are the "How it
works" section on Home: numbered steps on a line, each with a title and one short line,
drawn by `StepRow`. Bilva Resorts chose this layout on 25 November 2026 over a moving
band, a small bulleted row and a grid of cards. The line under "Get monthly income"
says income is not guaranteed; keep that on any point about income.

## Booking

Confirmed by Bilva Resorts on 24 November 2026: villa stays are not open yet, bookings
are taken as requests through the form, and no nightly rate is published. Nothing on
the Booking page may suggest that a stay can be booked or paid for today. When stays
open, update `bookingSteps` and `bookingNotes` in `src/lib/content.ts` and the hero tag
on the page.

## Location distances

The distances on the Location Highlights page and the Home page are road distances from
the Bilva Resorts pin, worked out on OpenStreetMap routing on 24 November 2026 and
rounded. They live in `src/lib/content.ts` (`locationHighlights`, `connectivity`,
`nearbyPlaces`). On the illustrated map, the black road from the highway to the resort
follows OpenStreetMap's route; the thinner roads follow the sketch Bilva Resorts supplied.

## Testimonials

The Testimonials page reads from `src/lib/testimonials.ts`. The list is empty until
Bilva Resorts supplies genuine reviews; add one entry per review and the page shows it.
While the list is empty and `launched` is `false`, the page shows three placeholder
cards so the layout can be reviewed. They disappear on launch or when the first review
is added. Never add a review that is not real, or without the reviewer's permission.

## Things that are deliberately switched off

Each of these turns on by filling in a value, with no code change:

- **WhatsApp buttons** appear once `contact.whatsapp` is set in `src/lib/site.ts`.
- **Phone, email and social links** appear once set in `src/lib/site.ts`.
- **RERA number** appears in the footer once `reraNumber` is set.
- **Villa availability** is behind a `features` flag.
- **Search engines** are blocked until `launched` is set to `true`.

## Leads and Google Sheets

Every form sends its details through `submitLeadToGoogleSheets` in `src/lib/leads.ts`
to a Google Apps Script web app, which adds one row to one of three tabs in a Google
Sheet: **Villa Sales Leads** (villa purchase, investment, site visits and every popup),
**Hotel Enquiries** and **Villa Stay Bookings**. The visitor's "I am enquiring about"
choice decides the tab; without one, the form does. Each tab has only the columns its
leads use. The script is
`google-apps-script/Code.gs`. The steps to connect a sheet are in
`GOOGLE-SHEETS-SETUP.md`.

- The web app address is `WEB_APP_URL` in `src/lib/leads.ts`, connected to the Bilva
  Resorts sheet on 8 December 2026. `NEXT_PUBLIC_GOOGLE_SCRIPT_URL` (see `.env.example`)
  replaces it when set. Either way it is built into the site at build time, so redeploy
  after changing it.
- Forms sent from a developer's computer land in the real sheet too. Use a test name
  and delete the row.
- With no address at all: on a developer's computer the forms work in test mode, say
  so on the confirmation, and save nothing; on the live site they show an error, so no
  lead is lost silently.
- The phone number must be a 10-digit Indian mobile number. +91, a leading 0, spaces
  and dashes are accepted and removed.
- A lead counts as sent only when the script answers that the row was saved. A wrong
  or private deployment shows the visitor an error with their details still in the form.

### The popup form

`LeadProvider` (in the root layout) holds one popup form for the whole site.

- It opens by itself 3.5 seconds after a visitor lands, once per browser session
  (`sessionStorage` key `bilva:lead-popup`). It waits if the visitor is typing or has
  the menu or gallery open. It does not open by itself on Contact, Privacy Policy or
  Terms.
- Any button can open it: `<LeadButton lead={leadPresets.price}>`, or
  `useLead().openLead({ source, title, subtitle })` from a client component. The
  `source` is written to the sheet's Source column.
- The wording of each popup is in `src/lib/lead-presets.ts`.

### "On request" sections

The cost sheet, the master plan, the floor plan, the brochure and the rental terms are
shown as teasers: a card or list that names what is inside, with the figures blurred,
and a button that opens the popup. Nothing real is hidden under the blur. The blurred
figures are stand-in characters, because Bilva Resorts has not yet supplied these
documents. The wording therefore says they are "sent", never "download". When the files
exist, the team sends them to each lead, or the buttons can be changed to open them.

## Images

- **Bilva's own images** live in `public/images`. On the Home page they appear in three
  places only: the Villas for sale card (`villa-pool.jpg`), the nameplate beside the
  Nakshatram dropdown (`villa-living.jpg`) and the hotel (`hotel-dusk.jpg`, in the hero
  and in the "Come and stay" pair).
- **Reference images** live in `public/images/ref` and are listed in `src/lib/images.ts`.
  Every one of them comes from balitecture.com and shows Balitecture's villas, not
  Bilva's. They are used on Bilva Resorts' confirmation that Balitecture gave
  permission. Keep that permission in writing, with the scope it covers, before the
  site goes live. Wherever one is shown as a picture it carries the label
  "Illustrative image"; the darkened backgrounds behind the enquiry bands carry none.
- To replace a reference image with one of Bilva's own, add the file to `public/images`
  and change its `src` in `src/lib/images.ts` (or in `src/lib/gallery.ts` for gallery
  tiles), then remove the "Illustrative image" note for that slot.
- `public/images/temp-brochure-villa.jpg` is no longer used and can be deleted.

## Logo

`brand-source/` holds the four official logo files (December 2026): white and green,
each with and without the two lines beside RESORTS. The leaf has one large middle leaf
and two smaller side leaves; never redraw it. The site uses the white ones, as they are:

- `public/brand/bilva-logo-no-lines-white.png`: in the header and on the popup form,
  where the logo is small and the lines would be too fine to see.
- `public/brand/bilva-logo-white.png`: the full logo with its lines, in the footer.
- `src/app/icon.png`: the green leaf on white, for the browser tab. Made by
  `node scripts/make-icon.mjs` from `brand-source/bilva-logo-green.png`.

The white logo goes on black or on a photograph. The green logo goes on white only,
never on cream, ivory, beige or grey. To change the logo, replace the files in
`brand-source/` and `public/brand/` under the same names and run the icon script.

## Temporary content

- No image slot is empty. Four still wait for Bilva's own material and show a reference
  photograph until it arrives: the bathroom render, the 360-degree tour, the villa floor
  plan and the site layout. The last two are blurred, tagged "On request" and open the
  popup form; they are photographs on purpose, because another developer's drawing must
  never be shown as Bilva's plan. Swap each one in `src/lib/images.ts` (`bathroom`,
  `tourLiving`, `planLiving`, `siteAerial`).
- The price is `price` in `src/lib/content.ts`: ₹1.5 Cr since 8 December 2026. The
  booking amount there is still the figure from the earlier cost sheet and needs
  confirming for the new price. It is only the starting value of one calculator field.
- The logo is covered under Logo above.
- The illustrated map in `src/components/LocationMap.tsx` places the site pin from the
  coordinates Bilva supplied; the other features are approximate and not to scale. The
  pin opens the Google Maps link held in `src/lib/site.ts` (`mapsUrl`).
- Privacy Policy and Terms are drafts for legal review.
