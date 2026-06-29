import { collection, query, where, getDocs, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { DisasterDocument, HeatmapEventDocument } from "../types/advanced.types";

export interface SafeRouteResult {
  safeRoute: google.maps.DirectionsRoute | null;
  allRoutes: google.maps.DirectionsRoute[];
  safetyScores: number[];
  warnings: string[];
}

// Ray casting algorithm for point in polygon
const isPointInPolygon = (point: { lat: number, lng: number }, polygon: { lat: number, lng: number }[]) => {
  const x = point.lng, y = point.lat;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng, yi = polygon[i].lat;
    const xj = polygon[j].lng, yj = polygon[j].lat;
    
    const intersect = ((yi > y) !== (yj > y))
        && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};

// Haversine formula
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3;
  const p1 = lat1 * Math.PI/180;
  const p2 = lat2 * Math.PI/180;
  const dp = (lat2-lat1) * Math.PI/180;
  const dl = (lon2-lon1) * Math.PI/180;
  const a = Math.sin(dp/2) * Math.sin(dp/2) +
            Math.cos(p1) * Math.cos(p2) *
            Math.sin(dl/2) * Math.sin(dl/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

export const getSafeRoute = async (
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<SafeRouteResult> => {
  if (!window.google || !window.google.maps) {
    throw new Error("Google Maps API not loaded");
  }

  const directionsService = new window.google.maps.DirectionsService();
  const request: google.maps.DirectionsRequest = {
    origin: new window.google.maps.LatLng(originLat, originLng),
    destination: new window.google.maps.LatLng(destLat, destLng),
    travelMode: window.google.maps.TravelMode.DRIVING,
    provideRouteAlternatives: true
  };

  try {
    const result = await directionsService.route(request);
    const routes = result.routes;
    
    // Fetch danger zones
    const disastersRef = collection(db, "disasters");
    const qDisasters = query(disastersRef, where("isActive", "==", true));
    const disSnap = await getDocs(qDisasters);
    const dangerZones: any[] = [];
    disSnap.forEach(doc => {
      const d = doc.data() as DisasterDocument;
      if (d.dangerZones) {
        dangerZones.push(...d.dangerZones);
      }
    });

    // Fetch heatmap events (last 7 days, weight > 7)
    const heatmapRef = collection(db, "heatmapEvents");
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const qHeatmap = query(heatmapRef, where("date", ">=", Timestamp.fromDate(sevenDaysAgo)));
    const heatSnap = await getDocs(qHeatmap);
    const heatmapEvents: HeatmapEventDocument[] = [];
    heatSnap.forEach(doc => {
      const data = doc.data() as HeatmapEventDocument;
      if (data.weight > 7) heatmapEvents.push(data);
    });

    const isNight = new Date().getHours() < 6 || new Date().getHours() >= 21;
    const scores: number[] = [];
    const routeWarnings: string[][] = [];

    // Score each route
    routes.forEach((route, index) => {
      let score = 100;
      const warnings: string[] = [];
      const path = route.overview_path;

      // Check danger zones
      let passedDangerZone = false;
      for (const zone of dangerZones) {
        let inside = false;
        // Check a subset of points to save computation
        for (let i=0; i<path.length; i+=5) {
          const pt = { lat: path[i].lat(), lng: path[i].lng() };
          if (isPointInPolygon(pt, zone.coordinates)) {
            inside = true;
            break;
          }
        }
        if (inside) {
          score -= 40;
          passedDangerZone = true;
          warnings.push(`Passes through ${zone.label}`);
        }
      }

      // Check heatmap events
      for (const event of heatmapEvents) {
        let close = false;
        for (let i=0; i<path.length; i+=10) {
          const dist = getDistance(path[i].lat(), path[i].lng(), event.latitude, event.longitude);
          if (dist <= 200) {
            close = true;
            break;
          }
        }
        if (close) {
          score -= 5;
          warnings.push(`Passes near recent high-severity ${event.type}`);
        }
      }

      if (isNight) {
        // basic heuristic: penalize all routes slightly at night, could be refined
        score -= 5; 
      }
      
      scores.push(score);
      routeWarnings.push(warnings);
    });

    // Find best route
    let bestIndex = 0;
    let highestScore = -999;
    scores.forEach((score, index) => {
      if (score > highestScore) {
        highestScore = score;
        bestIndex = index;
      }
    });

    const safeRoute = routes[bestIndex];
    const bestWarnings = routeWarnings[bestIndex];
    
    // Deduplicate warnings
    const finalWarnings = Array.from(new Set(bestWarnings));

    return {
      safeRoute: safeRoute || null,
      allRoutes: routes,
      safetyScores: scores,
      warnings: finalWarnings
    };

  } catch (error) {
    console.error("Directions request failed", error);
    throw error;
  }
};
