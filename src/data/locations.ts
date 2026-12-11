export interface CityLocation {
  city: string;
  label: string;
  latitude: number;
  longitude: number;
}

export const KARNATAKA_CITIES: CityLocation[] = [
  { city: 'Sullia', label: 'Sullia, Dakshina Kannada', latitude: 12.56, longitude: 75.39 },
  { city: 'Puttur', label: 'Puttur, Dakshina Kannada', latitude: 12.76, longitude: 75.20 },
  { city: 'Mangaluru', label: 'Mangaluru, Dakshina Kannada', latitude: 12.91, longitude: 74.86 },
  { city: 'Bengaluru', label: 'Bengaluru, Karnataka', latitude: 12.97, longitude: 77.59 },
  { city: 'Mysuru', label: 'Mysuru, Karnataka', latitude: 12.30, longitude: 76.64 },
  { city: 'Madikeri', label: 'Madikeri, Kodagu', latitude: 12.42, longitude: 75.74 },
  { city: 'Udupi', label: 'Udupi, Coastal Karnataka', latitude: 13.34, longitude: 74.75 },
];

export const AREA_PRESETS = KARNATAKA_CITIES;

export const KARNATAKA_DEFAULT_CENTER = { latitude: 12.91, longitude: 75.85 };

export function resolveAreaCoordinates(locationText: string): {
  city: string;
  latitude: number;
  longitude: number;
} {
  const query = locationText.trim().toLowerCase();
  if (!query) {
    return {
      city: KARNATAKA_CITIES[1].city,
      latitude: KARNATAKA_CITIES[1].latitude,
      longitude: KARNATAKA_CITIES[1].longitude,
    };
  }

  const matched = KARNATAKA_CITIES.find(
    (c) =>
      c.city.toLowerCase().includes(query) ||
      c.label.toLowerCase().includes(query) ||
      query.includes(c.city.toLowerCase()) ||
      (query.includes('sulya') && c.city === 'Sullia') ||
      (query.includes('mangalore') && c.city === 'Mangaluru') ||
      (query.includes('bangalore') && c.city === 'Bengaluru') ||
      (query.includes('mysore') && c.city === 'Mysuru')
  );

  if (matched) {
    return { city: matched.city, latitude: matched.latitude, longitude: matched.longitude };
  }

  return {
    city: 'Puttur',
    latitude: KARNATAKA_CITIES[1].latitude,
    longitude: KARNATAKA_CITIES[1].longitude,
  };
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
