import React, { useEffect, useRef } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { DisasterDocument, DisasterLocation } from "../../types/advanced.types";

interface DisasterMapLayerProps {
  disaster: DisasterDocument | null;
}

export const DisasterMapLayer: React.FC<DisasterMapLayerProps> = ({ disaster }) => {
  const map = useMap();
  const elementsRef = useRef<Array<google.maps.Marker | google.maps.Polygon | google.maps.Polyline>>([]);

  useEffect(() => {
    if (!map || !disaster?.isActive || !window.google) return;

    const googleMaps = window.google.maps;
    const currentElements: Array<google.maps.Marker | google.maps.Polygon | google.maps.Polyline> = [];

    const addLocationMarkers = (locations: DisasterLocation[] | undefined, label: string) => {
      locations?.forEach((location) => {
        const marker = new googleMaps.Marker({
          position: { lat: location.latitude, lng: location.longitude },
          map,
          title: location.name,
          label: { text: label, fontSize: "13px", fontWeight: "700" }
        });

        const infoWindow = new googleMaps.InfoWindow({
          content: `
            <div style="padding: 8px; max-width: 220px;">
              <h3 style="font-weight: 700; margin-bottom: 4px;">${location.name}</h3>
              <p style="font-size: 12px; margin-bottom: 4px;">${location.address}</p>
              <p style="font-size: 12px; margin-bottom: 4px;">Capacity: ${location.currentOccupancy}/${location.capacity}</p>
              <a href="tel:${location.contactPhone}" style="color: #2563eb; text-decoration: underline; font-size: 12px;">Call ${location.contactPhone}</a>
            </div>
          `
        });

        marker.addListener("click", () => {
          infoWindow.open(map, marker);
        });

        currentElements.push(marker);
      });
    };

    addLocationMarkers(disaster.shelters, "S");
    addLocationMarkers(disaster.reliefCamps, "R");
    addLocationMarkers(disaster.medicalCamps, "M");
    addLocationMarkers(disaster.foodCamps, "F");

    disaster.dangerZones?.forEach((zone) => {
      const polygon = new googleMaps.Polygon({
        paths: zone.coordinates,
        strokeColor: "#ef4444",
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: "#ef4444",
        fillOpacity: 0.35
      });
      polygon.setMap(map);
      currentElements.push(polygon);
    });

    disaster.safeZones?.forEach((zone) => {
      const polygon = new googleMaps.Polygon({
        paths: zone.coordinates,
        strokeColor: "#22c55e",
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: "#22c55e",
        fillOpacity: 0.25
      });
      polygon.setMap(map);
      currentElements.push(polygon);
    });

    disaster.evacuationRoutes?.forEach((route) => {
      const polyline = new googleMaps.Polyline({
        path: route.waypoints,
        geodesic: true,
        strokeColor: "#3b82f6",
        strokeOpacity: 0.8,
        strokeWeight: 4,
        icons: [
          {
            icon: { path: googleMaps.SymbolPath.FORWARD_CLOSED_ARROW },
            offset: "100%",
            repeat: "50px"
          }
        ]
      });
      polyline.setMap(map);
      currentElements.push(polyline);
    });

    elementsRef.current = currentElements;

    return () => {
      elementsRef.current.forEach((element) => element.setMap(null));
      elementsRef.current = [];
    };
  }, [map, disaster]);

  return null;
};
