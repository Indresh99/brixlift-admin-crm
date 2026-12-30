export function propertyTitle({ configurations = [], propertyType, purpose, locality, city }) {
  const apartment = /^(apartment|flat|multistorey apartment)$/i.test(propertyType);
  const residential = apartment || /villa|house|bungalow/i.test(propertyType);
  const sizes = configurations.map(({ bedrooms, configurationLabel }) =>
    Number(bedrooms) || Number(configurationLabel?.match(/(\d+(?:\.\d+)?)\s*bhk/i)?.[1])
  ).filter(size => size > 0);
  const layout = residential && sizes.length
    ? [...new Set(sizes)].sort((a, b) => a - b).join(" / ") + " BHK" : "";
  const type = apartment ? "Multistorey Apartment" : propertyType;
  const offer = purpose === "RENT" ? "for Rent" : purpose === "SALE" ? "for Sale" : "";
  const location = [locality?.trim(), city?.trim()].filter(Boolean).join(", ");
  return [layout, type, offer, location && "in " + location].filter(Boolean).join(" ");
}
