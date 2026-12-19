const month = value => /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : undefined;
const amount = n => Number.isFinite(n) && n >= 0 ? n : undefined;

function rates(trend) {
  if (trend?.unit !== "INR per sqft" || !Array.isArray(trend.months)) return [];
  const values = kind => trend.series?.find(row => row.kind === kind)?.values || [];
  const project = values("This Project");
  const locality = values("Locality Average");
  return trend.months.map((date, i) => ({
    month: month(date), project: amount(project[i]), locality: amount(locality[i]),
  })).filter(row => row.month && (row.project != null || row.locality != null));
}

export function importInsights(record, extras) {
  const project = record.project || {};
  const price = record.price?.currency === "INR" ? record.price : {};
  const fee = price.maintenance;
  return {
    description: record.description,
    highlights: record.highlights?.join("\n"),
    extraAmenities: extras.join("\n"),
    transactionType: record.transaction_type,
    ownership: record.ownership,
    facing: record.facing,
    overlooking: record.overlooking?.join(", "),
    flooring: record.flooring,
    additionalRooms: record.additional_rooms?.join(", "),
    water: record.water,
    electricity: record.electricity,
    unitsOnFloor: record.floor?.units_on_floor,
    possessionStatus: record.possession?.status,
    availableMonth: month(record.possession?.available_from),
    launchMonth: month(project.launched),
    projectPossessionMonth: month(project.possession_by),
    totalUnits: project.total_units,
    towers: project.towers,
    approvedBanks: project.approved_by_bank,
    projectConfigurations: project.configurations,
    bookingAmount: amount(price.booking_amount),
    ratePerSqFt: amount(price.per_sqft),
    securityDeposit: amount(price.security_deposit),
    brokerage: price.brokerage,
    includesOtherCharges: price.includes_other_charges,
    maintenanceTerms: fee?.currency === "INR" && amount(fee.amount) != null
      ? [`₹${fee.amount}`, fee.is_per_sqft && "per sq ft", fee.period].filter(Boolean).join(" ") : undefined,
    nearbyPlaces: (record.nearby_places || []).filter(place => place?.name).map(place => ({
      name: place.name, category: place.category, distanceKm: amount(place.distance_km),
    })),
    monthlyRates: rates(record.price_trend),
  };
}

export function insightsPayload(data) {
  if (!data) return undefined;
  const clean = obj => Object.fromEntries(Object.entries(obj)
    .map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])
    .filter(([, value]) => value != null && value !== ""));
  const result = clean(data);
  for (const key of ["nearbyPlaces", "monthlyRates"]) {
    result[key] = (data[key] || []).map(clean).filter(row => Object.keys(row).length);
  }
  const seen = new Set();
  for (const row of result.monthlyRates) {
    if (!month(row.month) || (row.project == null && row.locality == null))
      throw Error("Add a month and at least one rate for each price history entry.");
    if (seen.has(row.month)) throw Error("Use one price history entry per month.");
    seen.add(row.month);
  }
  if (result.nearbyPlaces.some(place => !place.name)) throw Error("Enter a name for each nearby place.");
  return result;
}
