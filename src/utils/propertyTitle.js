export function propertyTitle({ configurations = [], projectName, propertyType, purpose, locality, city }) {
  const apartment = /^(apartment|flat|multistorey apartment)$/i.test(propertyType);
  const residential = apartment || /villa|house|bungalow/i.test(propertyType);
  const flat = configurations[0] || {};
  const bedrooms = Number(flat.bedrooms) || flat.configurationLabel?.match(/(\d+(?:\.\d+)?)\s*bhk/i)?.[1];
  const layout = residential && bedrooms ? bedrooms + " BHK" : "";
  const area = flat.carpetAreaSqFt || flat.builtUpAreaSqFt || flat.superBuiltUpAreaSqFt;
  const type = apartment ? "Flat" : propertyType;
  const offer = purpose === "RENT" ? "for Rent" : purpose === "SALE" ? "for Sale" : "";
  const location = [projectName?.trim(), locality?.trim(), city?.trim()].filter(Boolean).join(", ");
  return [layout, residential && area && area + " Sqft", type, offer, location && "in " + location].filter(Boolean).join(" ");
}
