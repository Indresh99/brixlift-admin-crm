export function flatPhotos(property, option, index) {
  const photos = option.photoUrls?.length || index > 0
    ? option.photoUrls || []
    : [property.mainImageUrl, ...(property.imageUrls || property.imageUrlsText?.split(/\r?\n/) || [])];
  return [...new Set(photos.map(url => url?.trim()).filter(Boolean))];
}

export function makeMain(photos, url) {
  return [url, ...photos.filter(photo => photo !== url)];
}
