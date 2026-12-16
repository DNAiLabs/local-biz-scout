export const NICHES = [
  "Auto Repair", "Body Shop", "Plumbing", "HVAC", "Roofing", "Landscaping", "Salons/Barbers", "Restaurants",
  "Smoke/Vape/Hookah", "Food Trucks", "Gyms/Boxing", "Bars",
] as const;
export type Niche = (typeof NICHES)[number];

/** Overpass QL filters per niche (each line becomes nwr<filter>(around...)). */
export const NICHE_FILTERS: Record<Niche, string[]> = {
  "Auto Repair": ['["shop"="car_repair"]', '["shop"="tyres"]', '["craft"="car_repair"]'],
  "Body Shop": [
    '["shop"="car_repair"]["service:vehicle:body_repair"="yes"]',
    '["shop"="car_repair"]["name"~"body|collision|paint|auto body",i]',
    '["craft"="car_painter"]',
  ],
  Plumbing: ['["craft"="plumber"]', '["shop"="trade"]["trade"~"plumb",i]', '["name"~"plumb",i]["office"]'],
  HVAC: ['["craft"~"hvac|heating_engineer|air_conditioning",i]', '["name"~"hvac|heating|air condition",i]["shop"]', '["name"~"hvac|heating|air condition",i]["craft"]'],
  Roofing: ['["craft"="roofer"]', '["name"~"roof",i]["shop"]', '["name"~"roof",i]["office"]'],
  Landscaping: ['["craft"~"gardener|landscaper",i]', '["shop"="garden_centre"]', '["name"~"landscap|gardening|tree service",i]'],
  "Salons/Barbers": ['["shop"="hairdresser"]', '["shop"="beauty"]', '["shop"="barber"]'],
  Restaurants: ['["amenity"="restaurant"]', '["amenity"="fast_food"]["cuisine"]'],
  "Smoke/Vape/Hookah": ['["shop"="tobacco"]', '["shop"="e-cigarette"]', '["amenity"="hookah_lounge"]', '["shop"="hookah"]'],
  "Food Trucks": ['["amenity"="fast_food"]["street_vendor"="yes"]', '["amenity"="food_court"]', '["name"~"food truck|taco truck|lonchera",i]'],
  "Gyms/Boxing": ['["leisure"="fitness_centre"]', '["sport"~"boxing|martial_arts|mma|kickboxing",i]', '["leisure"="sports_centre"]["sport"~"boxing|martial",i]'],
  Bars: ['["amenity"="bar"]', '["amenity"="pub"]', '["amenity"="nightclub"]'],
};

/** Outreach categories (Daniel's own buckets, editable per lead). */
export const CATEGORIES = [
  "Barber", "Salon / Beauty", "Auto repair", "Body shop", "Plumbing / HVAC", "Roofing", "Landscaping",
  "Restaurant", "Food truck", "Smoke / Vape / Hookah", "Gym / Boxing", "Bar", "Other",
] as const;

export function categoryForNiche(niche: string, name = ""): string {
  const n = niche.toLowerCase();
  if (n.includes("salon") || n.includes("barber")) return /salon|beauty|nail|spa|lash|brow/i.test(name) ? "Salon / Beauty" : "Barber";
  if (n.includes("auto repair")) return "Auto repair";
  if (n.includes("body")) return "Body shop";
  if (n.includes("plumb") || n.includes("hvac")) return "Plumbing / HVAC";
  if (n.includes("roof")) return "Roofing";
  if (n.includes("landscap")) return "Landscaping";
  if (n.includes("food truck")) return "Food truck";
  if (n.includes("restaurant")) return "Restaurant";
  if (n.includes("smoke") || n.includes("vape") || n.includes("hookah")) return "Smoke / Vape / Hookah";
  if (n.includes("gym") || n.includes("boxing")) return "Gym / Boxing";
  if (n.includes("bar")) return "Bar";
  return "Other";
}
