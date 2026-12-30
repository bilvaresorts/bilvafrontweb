/**
 * Site photographs.
 *
 * Pictures of Villa Sravana and the site in Gokarna, December 2026: photographs,
 * film frames, and finished pictures retouched by Bilva. The hotel is still under
 * construction, so its pictures are renders (see src/lib/gallery.ts).
 *
 * Heroes have two crops: `src` for wide screens and `mobile` for upright ones, so
 * the subject is composed for both. IMAGE-MAPPING.md lists the original of each.
 *
 * To replace one, drop a new file in /public/images and change its `src` here.
 */

export type SiteImage = { src: string; alt: string; mobile?: string; position?: string };

const at = (path: string) => `/images/${path}.webp`;

const hero = (name: string) => ({
  src: at(`hero/desktop/${name}-desktop`),
  mobile: at(`hero/mobile/${name}-mobile`),
});

export const photos = {
  /* Heroes */
  heroHome: {
    ...hero("bilva-resort-hero"),
    alt: "White single-storey villa with warmly lit glass doors, beside its private pool at dusk",
  },
  heroVillas: {
    ...hero("villas-hero"),
    alt: "Garden beside the private pool, with an arched daybed under a slatted canopy, palms and a white boundary wall",
  },
  heroBooking: {
    ...hero("booking-hero"),
    alt: "Bedroom with an upholstered bed, patterned cushions and warm lamps, seen past a curtain",
  },
  heroHotel: {
    ...hero("hotel-hero"),
    alt: "Sun setting over forest and low hills near Gokarna",
  },
  heroInvestment: {
    ...hero("investment-hero"),
    alt: "Private pool at night, with sun loungers, a parasol and the lit garden pavilion",
  },
  heroLocation: {
    ...hero("location-hero"),
    alt: "View over green forest to the hills near Gokarna",
  },
  heroGallery: {
    ...hero("gallery-hero"),
    alt: "Living room with tan leather sofas and a timber ceiling, open to the kitchen and breakfast bar",
  },
  heroAbout: {
    ...hero("about-hero"),
    alt: "Open garden pavilion with a Buddha mural, wooden seating and a lawn",
  },
  heroTestimonials: {
    ...hero("bilva-resort-hero"),
    alt: "White single-storey villa with warmly lit glass doors, beside its private pool at dusk",
  },
  heroContact: {
    ...hero("contact-hero"),
    alt: "Arched blue front door of Villa Sravana, with blue planters and palms",
  },
  heroFaq: {
    ...hero("faq-hero"),
    alt: "Leather sofa, timber coffee table and patterned rug, with the kitchen behind",
  },
  heroPrivacy: {
    ...hero("privacy-hero"),
    alt: "Villa Sravana name on the textured entrance wall, between palms",
  },
  heroTerms: {
    ...hero("terms-hero"),
    alt: "Garden and palms reflected in the polished kitchen counter",
  },

  /* Offers */
  bookingPanel: {
    src: at("lifestyle/rent-a-villa-loungers"),
    alt: "Red sun loungers under a parasol by the pool, among palms and flowering plumeria",
  },
  stayVilla: {
    src: at("lifestyle/rent-a-villa-loungers"),
    alt: "Red sun loungers under a parasol by the pool, among palms and flowering plumeria",
  },
  villaCard: {
    src: at("pool/pool-garden-loungers"),
    alt: "Sun lounger and parasol on the lawn beside the private pool, with a daybed and palms behind",
  },
  villaPortrait: { src: at("villas/exteriors/villa-poolside-portrait"), alt: "" },

  /* Rooms */
  exterior: {
    src: at("villas/exteriors/villa-exterior-garden"),
    alt: "White single-storey villa with full-height glass doors facing its lawn and private pool",
  },
  livingDining: {
    src: at("villas/interiors/villa-living-room"),
    alt: "Living room with two leather sofas and a timber table on a patterned rug, open to the kitchen",
  },
  bedroom: {
    src: at("bedrooms/master-bedroom"),
    alt: "Bedroom with an upholstered bed under an arched wall, woven lamps and framed art",
  },
  privatePool: {
    src: at("pool/private-pool-night"),
    alt: "Private pool at night, with sun loungers, a parasol and the lit garden pavilion",
  },
  kitchen: {
    src: at("villas/interiors/villa-kitchen"),
    alt: "Kitchen with blue tiles, open shelves and a breakfast bar under a timber ceiling",
  },
  bathroom: {
    src: at("villas/interiors/villa-bathroom"),
    alt: "Bathroom with a backlit curved mirror above a white basin on a stone shelf",
  },
  outdoorLounge: {
    src: at("living-spaces/garden-pavilion-evening"),
    alt: "Garden pavilion with wooden seating and a Buddha mural, lit in the evening",
  },
  entrance: {
    src: at("villas/exteriors/villa-entrance-nameplate"),
    alt: "Villa entrance with the Villa Sravana name on a white wall, blue planters and palms",
  },

  /* Smaller pictures */
  intro: {
    src: at("living-spaces/garden-pavilion-daylight"),
    alt: "Garden pavilion in daylight, with wooden seating around a low table and a Buddha mural",
  },
  poolDaybed: {
    src: at("pool/pool-daybed-daylight"),
    alt: "Arched poolside daybed in daylight, framed by tropical planting",
  },
  nameplate: {
    src: at("villas/exteriors/villa-sravana-nameplate"),
    alt: "A carved wooden Villa Sravana nameplate on the villa wall",
  },
  approachRoad: {
    src: at("lifestyle/approach-road"),
    alt: "Approach road past a laterite stone wall, with the villa ahead",
  },
  siteVisit: {
    src: at("villas/exteriors/villa-entrance-garden"),
    alt: "White villa entrance with palms, planted beds, blue planters and an arched blue door",
  },

  /*
   * Behind the "on request" cards for the floor plan and the site layout. Both are
   * blurred photographs on purpose: nothing suggests the drawing itself is in the page.
   */
  planLiving: { src: at("villas/interiors/villa-living-kitchen-wide"), alt: "" },
  siteView: { src: at("villas/exteriors/villa-hillside"), alt: "" },

  /* Darkened backgrounds behind the enquiry bands. Decorative, so no alt text is read out. */
  bandHome: { src: at("backgrounds/villa-lawn-and-pool"), alt: "" },
  bandTestimonials: { src: at("backgrounds/pool-terrace-night"), alt: "" },
  bandVillas: { src: at("backgrounds/living-to-garden-night"), alt: "" },
  bandInvestment: { src: at("backgrounds/villa-terrace-night"), alt: "" },
  bandBooking: { src: at("backgrounds/garden-view-night"), alt: "" },
  bandAbout: { src: at("backgrounds/pavilion-lawn-night"), alt: "" },
  bandGallery: { src: at("backgrounds/daybed-garden-night"), alt: "" },
  bandLocation: { src: at("backgrounds/forest-valley"), alt: "" },
  bandFaq: { src: at("backgrounds/kitchen-candle"), alt: "" },
  bandHotel: { src: at("backgrounds/valley-view"), alt: "" },
} satisfies Record<string, SiteImage>;
