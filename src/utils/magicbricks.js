import { importInsights } from "./propertyInsights.js";

function photoUrl(value) {
  if (typeof value !== "string") return null;
  if (/^https:\/\/(?:[\w-]+\.)*(?:staticmb|magicbricks)\.com\//i.test(value)) return value;
  // Similar listings encode the project photo as caption|YYYY/MM/DD/filename.
  const path = value.split("|").at(-1).trim();
  if (/^\d{4}\/\d{2}\/\d{2}\/[\w .()-]+\.(?:jpe?g|png|webp)$/i.test(path)) {
    return "https://img.staticmb.com/mbimages/project/" + encodeURI(path);
  }
  return null;
}

export function magicbricksPhotos({ images, image, gallery }) {
  const candidates = [images?.cover, image, ...(images?.all || []),
    ...(gallery?.photos || []).map(photo => photo?.link)];
  return [...new Set(candidates.map(photoUrl).filter(Boolean))];
}

export function previewRequest(row, location, city, listingType) {
  if (!location) return row.id && ["properties/details", { property: row.id }];
  if (row.type === "project" && row.id) return ["projects/details", { project: row.id }];
  const locality = row.type === "locality" ? row.id : row.locality?.id;
  if (!locality && row.type !== "city") return null;
  const place = row.type === "city" ? row.name : row.city?.name || city;
  if (!place) return null;
  return ["properties/search", { city: place, locality: locality || "", listing_type: listingType }];
}

export function previewPhotos(data, locality) {
  if (!data.results) return magicbricksPhotos(data);
  return data.results
    .filter(item => !locality || String(item.location?.locality?.id) === String(locality))
    .map(item => magicbricksPhotos(item)[0]).filter(Boolean)
    .filter((url, index, urls) => urls.indexOf(url) === index).slice(0, 5);
}

function squareFeet(area) {
  const factor = { sqft: 1, sqm: 10.76391, sqyrd: 9, acre: 43560, hectare: 107639.1 }[area?.unit];
  return factor && area.value > 0 ? Math.round(area.value * factor) : "";
}

function propertyType(value) {
  if (/office/i.test(value)) return "Office";
  if (/shop|showroom/i.test(value)) return "Shop";
  if (/plot/i.test(value)) return "Plot";
  if (/land/i.test(value)) return "Land";
  if (/villa/i.test(value)) return "Villa";
  if (/apartment|flat|penthouse/i.test(value)) return "Apartment";
  return "";
}

export function mapMagicbricks(record) {
  if (!/^\d+$/.test(record?.id)) throw new Error("Missing Magicbricks listing ID.");
  const { location, project, price, area, possession } = record;
  const type = propertyType(record.property_type);
  const aliases = {
    POWER_BACK_UP: "POWER_BACKUP", GYMNASIUM: "GYM", INTERCOM_FACILITY: "INTERCOM",
    RAIN_WATER_HARVESTING: "RAINWATER_HARVESTING", SERVICE_GOODS_LIFT: "SERVICE_LIFT",
    BANK_ATM: "ATM", WASTE_DISPOSAL: "WASTE_MANAGEMENT", LAUNDRY_SERVICE: "LAUNDRY",
  };
  const supported = new Set(["LIFT", "POWER_BACKUP", "SWIMMING_POOL", "CLUB_HOUSE", "GYM",
    "CCTV", "RESERVED_PARKING", "VISITOR_PARKING", "PARK", "RAINWATER_HARVESTING",
    "CONFERENCE_ROOM", "MAINTENANCE_STAFF", ...Object.values(aliases)]);
  const amenities = [], extras = [];
  for (const item of record.amenities || []) {
    const name = item?.name?.trim();
    if (!name) continue;
    const key = name.toUpperCase().replace(/\W+/g, "_");
    const code = aliases[key] || key;
    if (supported.has(code)) {
      if (!amenities.includes(code)) amenities.push(code);
    } else if (!extras.includes(name)) extras.push(name);
  }
  const photos = magicbricksPhotos(record);
  return {
    insights: importInsights(record, extras),
    securityAvailable: extras.includes("Security"),
    propertyCode: "MB-" + record.id,
    title: record.title || "",
    projectName: project?.name || "",
    builderName: project?.developer || "",
    reraNumber: record.rera_ids?.join(", ") || "",
    propertyType: type,
    propertySubType: /commercial|shop|office|showroom/i.test(record.property_type)
      ? "Commercial" : type && type !== "Land" ? "Residential" : "",
    purpose: { rent: "RENT", sale: "SALE" }[record.listing_type] || "",
    status: "DRAFT",
    price: price?.currency === "INR" ? price.amount ?? "" : "",
    priceNegotiable: price?.is_negotiable === true,
    carpetAreaSqFt: squareFeet(area?.carpet),
    builtUpAreaSqFt: squareFeet(area?.covered),
    superBuiltUpAreaSqFt: squareFeet(area?.super),
    bedrooms: record.bedrooms ?? "",
    bathrooms: record.bathrooms ?? "",
    balconies: record.balconies ?? "",
    floorNumber: record.floor?.number ?? "",
    totalFloors: record.floor?.total ?? "",
    furnishingStatus: { furnished: "Furnished", "semi-furnished": "Semi Furnished",
      unfurnished: "Unfurnished" }[record.furnishing] || "",
    city: location?.city?.name || "",
    locality: location?.locality?.name || "",
    address: location?.address || "",
    landmark: location?.landmark || "",
    latitude: location?.latitude ?? "",
    longitude: location?.longitude ?? "",
    readyToMove: /^ready to move$/i.test(possession?.status),
    possessionDate: /^\d{4}-\d\d-\d\d$/.test(possession?.available_from) ? possession.available_from : "",
    amenities,
    liftAvailable: amenities.includes("LIFT"),
    parkingAvailable: amenities.includes("RESERVED_PARKING"),
    powerBackup: amenities.includes("POWER_BACKUP"),
    brochureUrl: typeof project?.brochure === "string" && /^https?:\/\//i.test(project.brochure)
      ? project.brochure : "",
    mainImageUrl: photos[0] || "",
    imageUrls: photos,
    listedBy: { owner: "OWNER", agent: "AGENT", builder: "BUILDER" }[record.lister?.type?.toLowerCase()] || "",
  };
}
