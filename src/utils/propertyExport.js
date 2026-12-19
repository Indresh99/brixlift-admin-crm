const text = (value) => value == null ? "" : String(value);
const numberText = (value) => value == null ? "" : String(value);

export function propertyFromExport(payload) {
  const record = payload?.data || payload;
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new Error("The export file does not contain a property record.");
  }
  const location = record.location || {};
  const area = record.area || {};
  const carpet = area.carpet?.value ?? area.carpet;
  const covered = area.covered?.value ?? area.covered;
  const superBuilt = area.super_built_up?.value ?? area.superBuiltUp?.value;
  const price = record.price?.amount ?? record.price?.value ?? record.price;
  const project = record.project || {};
  const amenities = (record.amenities || []).map((item) =>
    typeof item === "string" ? item : item.name,
  ).filter(Boolean);
  const imageUrls = [record.image, record.main_image, record.mainImageUrl,
    ...(record.images || []), ...(record.photos || [])]
    .map((item) => typeof item === "string" ? item : item?.url || item?.link)
    .filter(Boolean);
  return {
    propertyCode: record.propertyCode || `MB-${record.id || Date.now()}`,
    title: text(record.title || record.name || record.project_name),
    projectName: text(project.name || record.project_name || record.name),
    builderName: text(project.developer || record.builderName), reraNumber: text((record.rera_ids || [])[0]),
    propertyType: text(record.property_type || "Apartment"), propertySubType: "Residential",
    purpose: String(record.listing_type || "sale").toUpperCase() === "RENT" ? "RENT" : "SALE",
    price: numberText(price), priceUnit: "INR", carpetAreaSqFt: numberText(carpet),
    builtUpAreaSqFt: numberText(covered), superBuiltUpAreaSqFt: numberText(superBuilt),
    bedrooms: numberText(record.bedrooms), bathrooms: numberText(record.bathrooms), balconies: numberText(record.balconies),
    furnishingStatus: text(record.furnishing || "Unfurnished"), floorNumber: numberText(record.floor?.number),
    totalFloors: numberText(record.floor?.total), city: text(location.city?.name || location.city),
    locality: text(location.locality?.name || location.locality), latitude: numberText(location.latitude),
    longitude: numberText(location.longitude), description: text(record.description), amenities,
    mainImageUrl: imageUrls[0] || "", imageUrlsText: imageUrls.slice(1).join("\n"),
    configurations: [{ configurationLabel: `${record.bedrooms || ""} BHK`, price: numberText(price),
      maintenanceCharges: "", priceUnit: "INR", priceNegotiable: false, carpetAreaSqFt: numberText(carpet),
      builtUpAreaSqFt: numberText(covered), superBuiltUpAreaSqFt: numberText(superBuilt), bedrooms: numberText(record.bedrooms),
      bathrooms: numberText(record.bathrooms), balconies: numberText(record.balconies), floorNumber: numberText(record.floor?.number), totalFloors: numberText(record.floor?.total) }],
    sourceExportId: text(record.id),
  };
}
