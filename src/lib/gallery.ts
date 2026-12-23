/**
 * Gallery images.
 *
 * `kind` drives the corner caption:
 *   photo         a photograph supplied by Bilva Resorts
 *   retouched     a picture of the villa retouched by Bilva Resorts, so not captioned as a photograph
 *   render        an artist's impression supplied by Bilva Resorts
 *   illustrative  an image that is not of Bilva Resorts; none are used at present
 */

export type GalleryCategory =
  | "Exterior"
  | "Living room"
  | "Bedrooms"
  | "Kitchen"
  | "Bathroom"
  | "Pool and garden"
  | "Outdoor living"
  | "Villa naming"
  | "Hotel";

export type GalleryKind = "render" | "photo" | "retouched" | "illustrative";

export type GalleryImage = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  kind: GalleryKind;
  categories: GalleryCategory[];
};

export const kindLabel: Record<GalleryKind, string> = {
  render: "Artist's impression",
  photo: "Photograph",
  retouched: "",
  illustrative: "Illustrative image",
};

const photo = (
  path: string,
  width: number,
  height: number,
  caption: string,
  alt: string,
  categories: GalleryCategory[],
): GalleryImage => ({ src: `/images/${path}.webp`, alt, caption, width, height, kind: "photo", categories });

const retouched = (...args: Parameters<typeof photo>): GalleryImage => ({ ...photo(...args), kind: "retouched" });

const poolside = retouched(
  "hero/desktop/bilva-resort-hero-desktop",
  1448,
  1086,
  "The villa beside its pool at dusk",
  "White single-storey villa with warmly lit glass doors, beside its private pool at dusk",
  ["Exterior"],
);

const lawnView = retouched(
  "villas/exteriors/villa-exterior-garden",
  1448,
  1086,
  "The villa from the lawn",
  "White single-storey villa with full-height glass doors facing its lawn and private pool",
  ["Exterior"],
);

const entrance = retouched(
  "villas/exteriors/villa-entrance-garden",
  1536,
  1024,
  "The entrance to Villa Sravana",
  "White villa entrance with palms, planted beds, blue planters and an arched blue door",
  ["Exterior"],
);

const living = retouched(
  "villas/interiors/villa-living-room",
  1536,
  1024,
  "Living room, open to the kitchen",
  "Living room with two leather sofas and a timber table on a patterned rug, open to the kitchen",
  ["Living room"],
);

const sofas = retouched(
  "hero/desktop/gallery-hero-desktop",
  1536,
  1024,
  "Sofas and breakfast bar",
  "Leather sofas in front of a breakfast bar and blue-tiled kitchen",
  ["Living room"],
);

const mediaWall = retouched(
  "villas/interiors/villa-media-wall",
  1452,
  1083,
  "Living room media wall",
  "White media wall with a television set, pottery in lit niches and a guitar",
  ["Living room"],
);

const masterBed = retouched(
  "bedrooms/master-bedroom-daylight",
  1536,
  1024,
  "Master bedroom",
  "Bed with patterned cushions under an arched wall, a macrame hanging and woven lamps",
  ["Bedrooms"],
);

const masterRoom = photo(
  "bedrooms/master-bedroom",
  2400,
  1600,
  "Master bedroom in the evening",
  "Bedroom with an upholstered bed under an arched wall, woven lamps and framed art",
  ["Bedrooms"],
);

const secondBed = retouched(
  "bedrooms/second-bedroom-daylight",
  1536,
  1024,
  "Second bedroom",
  "Bedroom with a striped bed, patterned cushions, a carved wall plate and a terracotta arch",
  ["Bedrooms"],
);

const secondDressing = photo(
  "bedrooms/second-bedroom-dressing",
  1600,
  1066,
  "Second bedroom: wardrobe and dressing table",
  "Bedroom with a carved wooden wardrobe, a dressing table and a bed with patterned cushions",
  ["Bedrooms"],
);

const kitchen = retouched(
  "villas/interiors/villa-kitchen",
  1536,
  1024,
  "Kitchen in the evening",
  "Kitchen with blue tiles, open shelves and a breakfast bar under a timber ceiling",
  ["Kitchen"],
);

const breakfastBar = retouched(
  "villas/interiors/villa-breakfast-bar",
  1536,
  1024,
  "Kitchen and breakfast bar",
  "Breakfast bar with three stools in front of a blue-tiled kitchen",
  ["Kitchen"],
);

const basin = photo(
  "villas/interiors/villa-bathroom",
  2400,
  1600,
  "Bathroom basin",
  "Backlit curved mirror above a white basin on a stone shelf",
  ["Bathroom"],
);

const mirror = photo(
  "villas/interiors/villa-bathroom-mirror",
  2000,
  1333,
  "Bathroom with a backlit mirror",
  "White basin under a backlit mirror, beside a timber door",
  ["Bathroom"],
);

const poolNight = retouched(
  "pool/private-pool-night",
  1536,
  1024,
  "The pool and garden at night",
  "Private pool at night, with sun loungers, a parasol and the lit garden pavilion",
  ["Pool and garden"],
);

const lounger = retouched(
  "pool/pool-garden-loungers",
  1448,
  1086,
  "Sun lounger beside the pool",
  "Sun lounger and parasol on the lawn beside the private pool, with palms behind",
  ["Pool and garden"],
);

const daybed = photo(
  "pool/pool-garden-daylight",
  2000,
  1437,
  "Garden and daybed beside the pool",
  "Arched daybed under a slatted canopy, with palms, planted beds and a corner of the pool",
  ["Pool and garden"],
);

const parasol = retouched(
  "lifestyle/rent-a-villa-loungers",
  1448,
  1086,
  "Loungers under the parasol",
  "Red sun loungers under a parasol by the pool, among palms and flowering plumeria",
  ["Pool and garden"],
);

const pavilionDay = retouched(
  "living-spaces/garden-pavilion-daylight",
  1536,
  1024,
  "Garden pavilion beside the lawn",
  "Open pavilion with a Buddha mural and wooden seating, beside a lawn and planting",
  ["Outdoor living"],
);

const pavilionNight = retouched(
  "living-spaces/garden-pavilion-evening",
  1536,
  1024,
  "Garden pavilion in the evening",
  "Garden pavilion with wooden seating and a Buddha mural, lit in the evening",
  ["Outdoor living"],
);

const nameOnWall = retouched(
  "villas/exteriors/villa-entrance-nameplate",
  1536,
  1024,
  "The villa name at the entrance",
  "The Villa Sravana name on a white wall, with blue planters and palms",
  ["Villa naming"],
);

/** The six tiles shown on the Home page, in order. */
export const galleryHighlights: GalleryImage[] = [entrance, mediaWall, daybed, pavilionDay, breakfastBar, masterBed];

/** Every gallery image, in the order the page and the viewer show them. The hotel and the name boards are renders. */
export const galleryImages: GalleryImage[] = [
  poolside,
  lawnView,
  entrance,
  living,
  sofas,
  mediaWall,
  masterBed,
  masterRoom,
  secondBed,
  secondDressing,
  kitchen,
  breakfastBar,
  basin,
  mirror,
  poolNight,
  lounger,
  daybed,
  parasol,
  pavilionDay,
  pavilionNight,
  nameOnWall,
  {
    src: "/images/nakshatra-board.jpg",
    alt: "Garden signboard carrying a plaque for each of the 27 Nakshatras",
    caption: "Concept for the Nakshatra name boards",
    width: 1089,
    height: 1177,
    kind: "render",
    categories: ["Villa naming"],
  },
  {
    src: "/images/hotel-pool.jpg",
    alt: "Three-storey hotel with arched ground floor and balconies behind an infinity pool",
    caption: "The hotel and its pool deck",
    width: 1536,
    height: 963,
    kind: "render",
    categories: ["Hotel"],
  },
  {
    src: "/images/hotel-lawn.jpg",
    alt: "Hotel event lawn with a white arched pavilion and seating, looking out to the sea",
    caption: "The hotel lawn, looking towards the sea",
    width: 1536,
    height: 1024,
    kind: "render",
    categories: ["Hotel"],
  },
];

export type GallerySection = { light: string; bold: string; groups: GalleryCategory[] };

/** The Gallery page: the villa room by room, then the hotel. */
export const gallerySections: GallerySection[] = [
  {
    light: "The",
    bold: "Villa.",
    groups: [
      "Exterior",
      "Living room",
      "Bedrooms",
      "Kitchen",
      "Bathroom",
      "Pool and garden",
      "Outdoor living",
      "Villa naming",
    ],
  },
  { light: "The", bold: "Hotel.", groups: ["Hotel"] },
];
