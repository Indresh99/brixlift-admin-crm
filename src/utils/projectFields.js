export const detailSections = {
  "Development": [
    ["status","Construction status"], ["property_type","Property type"], ["project_type","Project type"],
    ["configurations","Configurations"], ["bedrooms","Bedroom counts, comma separated","list"],
    ["total_units","Total units","count"], ["towers","Towers","count"], ["floors","Floors","count"],
    ["area.value","Land area","number"], ["area.unit","Area unit"],
    ["launched","Launch","month"], ["possession_by","Possession","month"],
    ["description","Overview","long"], ["specifications_text","Specifications","long"],
  ],
  "Pricing and approvals": [
    ["price.min","Minimum price (₹)","number"], ["price.max","Maximum price (₹)","number"],
    ["price.per_sqft_min","Minimum ₹ per sq ft","number"], ["price.per_sqft_max","Maximum ₹ per sq ft","number"],
    ["price.display","Price label"], ["rera.ids","RERA numbers, comma separated","list"],
    ["approved_by_banks","Approved banks, comma separated","list"],
  ],
  "Location": [
    ["location.locality.name","Locality"], ["location.city.name","City"], ["location.state","State"],
    ["location.pincode","PIN code"], ["location.latitude","Latitude","coordinate"], ["location.longitude","Longitude","coordinate"],
    ["location.address","Address","long"], ["locality.introduction","Neighbourhood overview","long"],
    ["locality.physical_infrastructure","Physical infrastructure","long"],
    ["locality.social_infrastructure","Social infrastructure","long"], ["locality.nearby_hubs","Employment hubs","long"],
  ],
  "Developer": [
    ["developer.name","Developer name"], ["developer.experience_years","Experience in years","count"],
    ["developer.total_projects","Total projects","count"], ["developer.ongoing_projects","Ongoing projects","count"],
    ["developer.completed_projects","Completed projects","count"], ["developer.about","About the developer","long"],
  ],
};
export const groups = [
  ["amenities","Amenities","amenity",[["name","Amenity"]]],
  ["unit_plans","Unit plans","plan",[["configuration","Configuration"],["carpet_area.value","Carpet area","number"],["carpet_area.unit","Unit"]]],
  ["locality.nearby_places","Nearby places","place",[["name","Place"],["category","Category"],["distance_km","Distance (km)","number"]]],
  ["faqs","FAQs","question",[["question","Question","long"],["answer","Answer","long"]]],
];
