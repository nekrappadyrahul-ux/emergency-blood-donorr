export interface AreaPreset {
  label: string;
  city: string;
  latitude: number;
  longitude: number;
}

export const AREA_PRESETS: AreaPreset[] = [
  {
    label: 'Sullia Town (KVG / Taluk)',
    city: 'Sullia',
    latitude: 12.5635,
    longitude: 75.3895,
  },
  {
    label: 'Kurunjibag, Sullia',
    city: 'Sullia',
    latitude: 12.5649,
    longitude: 75.3911,
  },
  {
    label: 'Mangaluru City (Hampankatta / Wenlock)',
    city: 'Mangaluru',
    latitude: 12.8673,
    longitude: 74.843,
  },
  {
    label: 'Attavar / Kankanady, Mangaluru',
    city: 'Mangaluru',
    latitude: 12.8645,
    longitude: 74.855,
  },
  {
    label: 'Kadri / Bejai, Mangaluru',
    city: 'Mangaluru',
    latitude: 12.887,
    longitude: 74.848,
  },
];

export function resolveAreaCoordinates(locationText: string): {
  latitude: number;
  longitude: number;
} {
  const query = locationText.trim().toLowerCase();
  if (!query) {
    return { latitude: AREA_PRESETS[0].latitude, longitude: AREA_PRESETS[0].longitude };
  }

  const matched = AREA_PRESETS.find(
    (p) =>
      p.label.toLowerCase().includes(query) ||
      p.city.toLowerCase().includes(query) ||
      query.includes(p.city.toLowerCase())
  );

  if (matched) {
    return { latitude: matched.latitude, longitude: matched.longitude };
  }

  // Default to Sullia
  return { latitude: AREA_PRESETS[0].latitude, longitude: AREA_PRESETS[0].longitude };
}
