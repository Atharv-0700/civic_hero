import React, { useEffect, useState, useRef } from "react";
import { getSafeRoute, SafeRouteResult } from "../../services/safeRouteService";
import { Navigation, AlertTriangle, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SafeRouteOverlayProps {
  map: google.maps.Map | null;
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  onRouteCalculated?: (result: SafeRouteResult) => void;
}

export const SafeRouteOverlay: React.FC<SafeRouteOverlayProps> = ({
  map,
  origin,
  destination,
  onRouteCalculated
}) => {
  const [result, setResult] = useState<SafeRouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    let isMounted = true;
    
    const calculateRoute = async () => {
      setIsLoading(true);
      try {
        const routeResult = await getSafeRoute(origin.lat, origin.lng, destination.lat, destination.lng);
        if (isMounted) {
          setResult(routeResult);
          if (onRouteCalculated) onRouteCalculated(routeResult);
          if (map) drawRoutes(routeResult);
        }
      } catch (err: any) {
        if (isMounted) setError(err.message || "Failed to calculate route");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    calculateRoute();

    return () => {
      isMounted = false;
      if (map) clearPolylines();
    };
  }, [map, origin.lat, origin.lng, destination.lat, destination.lng]);

  const clearPolylines = () => {
    polylinesRef.current.forEach(p => p.setMap(null));
    polylinesRef.current = [];
  };

  const drawRoutes = (routeResult: SafeRouteResult) => {
    clearPolylines();
    if (!map) return;

    // Draw alternatives first (underneath)
    routeResult.allRoutes.forEach(route => {
      if (route === routeResult.safeRoute) return; // Skip safe route, draw it last
      
      const polyline = new window.google.maps.Polyline({
        path: route.overview_path,
        geodesic: true,
        strokeColor: "#94a3b8",
        strokeOpacity: 0.7,
        strokeWeight: 4,
        icons: [{
          icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 },
          offset: '0',
          repeat: '20px'
        }]
      });
      polyline.setMap(map);
      polylinesRef.current.push(polyline);
    });

    // Draw safe route
    if (routeResult.safeRoute) {
      const isDangerous = routeResult.safetyScores[routeResult.allRoutes.indexOf(routeResult.safeRoute)] < 50;
      
      const safePolyline = new window.google.maps.Polyline({
        path: routeResult.safeRoute.overview_path,
        geodesic: true,
        strokeColor: isDangerous ? "#f59e0b" : "#22c55e",
        strokeOpacity: 1.0,
        strokeWeight: 6,
        zIndex: 50 // Ensure on top
      });
      safePolyline.setMap(map);
      polylinesRef.current.push(safePolyline);
      
      // Auto-fit bounds
      const bounds = new window.google.maps.LatLngBounds();
      routeResult.safeRoute.overview_path.forEach(p => bounds.extend(p));
      map.fitBounds(bounds);
    }
  };

  const handleNavigate = () => {
    const url = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}`;
    window.open(url, '_blank');
  };

  // Render floating card over map
  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className={map ? "absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-[100] overflow-hidden" : "w-full bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden"}
      >
        {isLoading && (
          <div className="p-4 flex items-center justify-center space-x-3">
            <div className="h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm font-medium text-slate-600">Calculating safe route...</span>
          </div>
        )}

        {error && !isLoading && (
          <div className="p-4 bg-red-50 text-red-700 flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <p className="text-xs font-medium">Navigation error: {error}</p>
          </div>
        )}

        {result && !isLoading && (
          <div className="p-4">
            <div className="flex items-center gap-2 mb-3">
              {result.warnings.length === 0 ? (
                <ShieldCheck className="h-5 w-5 text-green-500" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              )}
              <h3 className="font-bold text-slate-800 text-sm">
                {result.warnings.length === 0 ? "Safe Route Selected" : "Route Requires Caution"}
              </h3>
            </div>
            
            {result.safeRoute && (
              <div className="text-xs font-semibold text-slate-600 mb-3 flex gap-4">
                <span>{result.safeRoute.legs[0].distance?.text}</span>
                <span>{result.safeRoute.legs[0].duration?.text}</span>
              </div>
            )}

            <div className="space-y-2 mb-4">
              {result.warnings.length === 0 ? (
                <span className="inline-block px-2 py-1 bg-green-50 text-green-700 rounded text-[10px] font-bold">
                  No hazards detected on this route
                </span>
              ) : (
                result.warnings.map((w, i) => (
                  <div key={i} className="px-2 py-1 bg-amber-50 text-amber-700 rounded text-[10px] font-bold">
                    ⚠️ {w}
                  </div>
                ))
              )}
              {result.warnings.length > 0 && result.allRoutes.length > 0 && Math.max(...result.safetyScores) < 60 && (
                <div className="px-2 py-1 bg-red-50 text-red-700 rounded text-[10px] font-bold mt-1">
                  ⚠️ All routes pass through hazard zones. Proceed with extreme caution.
                </div>
              )}
            </div>

            <button 
              onClick={handleNavigate}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2"
            >
              <Navigation className="h-4 w-4" /> Start Navigation
            </button>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
