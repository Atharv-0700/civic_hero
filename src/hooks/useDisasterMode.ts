import { useState, useEffect } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { DisasterDocument, DisasterModeState } from "../types/advanced.types";

export const useDisasterMode = (): DisasterModeState & { activeDisasters: DisasterDocument[] } => {
  const [activeDisasters, setActiveDisasters] = useState<DisasterDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check local storage for cached disaster while loading
    const cached = localStorage.getItem("civic_hero_active_disasters");
    if (cached) {
      try {
        setActiveDisasters(JSON.parse(cached));
      } catch (e) {}
    }

    const q = query(
      collection(db, "disasters"),
      where("isActive", "==", true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const disasters: DisasterDocument[] = [];
      snapshot.forEach((doc) => {
        disasters.push({ id: doc.id, ...doc.data() } as DisasterDocument);
      });
      setActiveDisasters(disasters);
      setIsLoading(false);
      localStorage.setItem("civic_hero_active_disasters", JSON.stringify(disasters));
    }, (error) => {
      console.error("Error fetching disasters:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return {
    isActive: activeDisasters.length > 0,
    activeDisaster: activeDisasters.length > 0 ? activeDisasters[0] : null,
    activeDisasters,
    isLoading,
  };
};
