export const categories = ["gallery","elevation","interior","amenities","floor-plan","master-plan","location","construction","other"];

export function pageForm(row) {
  const {page,decision,category,caption,alt,reason,rotation,left,top,right,bottom} = row;
  return {page, decision, category:category || "gallery", caption:caption || "", alt:alt || "",
    reason:reason || "",rotation:rotation || 0,left:left || 0,top:top || 0,right:right || 0,bottom:bottom || 0};
}

export function mergePages(photos,pages) {
  const result = new Map(photos.map(p=>[p.link,p]));
  for (const {url,caption,alt,category,decision} of pages) {
    if (url && decision==="SELECTED" && !result.has(url)) result.set(url,{link:url,caption,alt,category});
  }
  return [...result.values()];
}

export function movePhoto(rows,from,to) {
  if (![from,to].every(i=>Number.isInteger(i) && i>=0 && i<rows.length)) return rows;
  const next = rows.slice();
  next.splice(to,0,...next.splice(from,1));
  return next;
}
