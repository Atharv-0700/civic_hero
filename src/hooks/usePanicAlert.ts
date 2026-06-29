import { useState, useEffect } from "react";
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { PanicAlertDocument } from "../types/advanced.types";

export const usePanicAlert = () => {
  const [activeAlerts, setActiveAlerts] = useState<PanicAlertDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const subscribeToPanicAlerts = () => {
    const q = query(
      collection(db, "panicAlerts"),
      where("status", "in", ["active", "acknowledged"])
    );
    
    return onSnapshot(q, (snapshot) => {
      const alerts: PanicAlertDocument[] = [];
      snapshot.forEach(doc => {
        alerts.push({ id: doc.id, ...doc.data() } as PanicAlertDocument);
      });
      setActiveAlerts(alerts);
      setIsLoading(false);
    });
  };

  const triggerPanic = async (requestId: string, heroId: string, heroName: string) => {
    return new Promise<string>(async (resolve, reject) => {
      let lat = 0, lng = 0;
      let address = "Unknown location";

      const submitAlert = async () => {
        try {
          const docRef = await addDoc(collection(db, "panicAlerts"), {
            heroId,
            heroName,
            requestId,
            latitude: lat,
            longitude: lng,
            address,
            status: "active",
            notifiedHeroes: [],
            notifiedAdmins: [],
            acknowledgedBy: null,
            acknowledgedAt: null,
            resolvedAt: null,
            createdAt: serverTimestamp()
          });
          resolve(docRef.id);
        } catch (e) {
          reject(e);
        }
      };

      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            lat = position.coords.latitude;
            lng = position.coords.longitude;
            address = `GPS Coordinates: (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
            // Normally reverse geocode here via Google Maps Geocoding API
            submitAlert();
          },
          () => submitAlert(),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      } else {
        submitAlert();
      }
    });
  };

  const acknowledgePanic = async (alertId: string, adminUid: string) => {
    await updateDoc(doc(db, "panicAlerts", alertId), {
      status: "acknowledged",
      acknowledgedBy: adminUid,
      acknowledgedAt: serverTimestamp()
    });
  };

  const resolvePanic = async (alertId: string) => {
    await updateDoc(doc(db, "panicAlerts", alertId), {
      status: "resolved",
      resolvedAt: serverTimestamp()
    });
  };

  return {
    activeAlerts,
    isLoading,
    subscribeToPanicAlerts,
    triggerPanic,
    acknowledgePanic,
    resolvePanic
  };
};
