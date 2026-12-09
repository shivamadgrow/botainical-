export interface GeocodeResult {
  pincode: string;
  latitude: number;
  longitude: number;
  formattedArea: string;
  provider: "google" | "mock-ncr";
}

const NCR_COORDS: Record<string, { lat: number; lng: number; area: string }> = {
  "110017": { lat: 28.5245, lng: 77.2066, area: "Saket, New Delhi" },
  "110074": { lat: 28.4979, lng: 77.1855, area: "Chhatarpur, New Delhi" },
  "110001": { lat: 28.6315, lng: 77.2167, area: "Connaught Place, New Delhi" },
  "110024": { lat: 28.5677, lng: 77.2433, area: "Lajpat Nagar, New Delhi" },
  "122002": { lat: 28.4950, lng: 77.0895, area: "DLF Phase II, Gurugram" },
  "122009": { lat: 28.4595, lng: 77.0725, area: "Sushant Lok, Gurugram" },
  "201301": { lat: 28.5823, lng: 77.3168, area: "Sector 15–62, Noida" },
  "201304": { lat: 28.5562, lng: 77.3596, area: "Sector 44–104, Noida" },
  "201014": { lat: 28.6418, lng: 77.3714, area: "Indirapuram, Ghaziabad" },
};

/**
 * Configurable mapping provider abstraction.
 * Uses Google Geocoding API when MAPS_PROVIDER=google and GOOGLE_MAPS_API_KEY is set;
 * otherwise resolves verified Delhi NCR zone coordinates safely.
 */
export async function geocodeDelhiNcrPincode(
  pincode: string
): Promise<GeocodeResult | null> {
  const provider = process.env.MAPS_PROVIDER?.toLowerCase();
  const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  if (provider === "google" && apiKey) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?components=postal_code:${encodeURIComponent(
        pincode
      )}|country:IN&key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, { next: { revalidate: 86400 } });
      if (res.ok) {
        const json = await res.json();
        const first = json.results?.[0];
        if (first?.geometry?.location) {
          return {
            pincode,
            latitude: first.geometry.location.lat,
            longitude: first.geometry.location.lng,
            formattedArea: first.formatted_address ?? pincode,
            provider: "google",
          };
        }
      }
    } catch {
      // Fall through to NCR lookup
    }
  }

  const found = NCR_COORDS[pincode];
  if (!found) return null;
  return {
    pincode,
    latitude: found.lat,
    longitude: found.lng,
    formattedArea: found.area,
    provider: "mock-ncr",
  };
}
