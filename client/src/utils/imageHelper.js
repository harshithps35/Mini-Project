/**
 * Image URL resolver & fallback handler for Property images
 */

export const FALLBACK_IMAGES = {
  RESIDENTIAL_PLOT: '/images/residential_plot.jpg',
  AGRICULTURAL_LAND: '/images/agricultural_land.jpg',
  COMMERCIAL_PLOT: '/images/commercial_plot.jpg',
  DEFAULT: '/images/placeholder_land.svg',
};

export function getFallbackImage(propertyType) {
  if (propertyType && FALLBACK_IMAGES[propertyType]) {
    return FALLBACK_IMAGES[propertyType];
  }
  return FALLBACK_IMAGES.RESIDENTIAL_PLOT;
}

export function getPropertyImageUrl(imageUrl, propertyType) {
  if (!imageUrl || typeof imageUrl !== 'string' || imageUrl.trim() === '') {
    return getFallbackImage(propertyType);
  }

  const trimmed = imageUrl.trim();

  // If already full HTTP URL, data URI, or absolute local path
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  // Otherwise assume it is a stored document / upload identifier
  return `/api/documents/download/${encodeURIComponent(trimmed)}`;
}

export function handleImageError(e, propertyType) {
  e.currentTarget.onerror = null; // Prevent infinite fallback loops
  e.currentTarget.src = getFallbackImage(propertyType);
}
