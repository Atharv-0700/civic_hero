import { useState, useEffect } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { HelpRequestData } from "../types/index";

export const useOfflineSync = () => {
  const [isOffline, setIsOffline] = useState(typeof navigator !== "undefined" ? !navigator.onLine : false);
  const [pendingSyncs, setPendingSyncs] = useState<any[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => {
      setIsOffline(false);
      syncPendingRequests();
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Initial load
    const stored = localStorage.getItem("civic_hero_offline_queue");
    if (stored) {
      setPendingSyncs(JSON.parse(stored));
      if (navigator.onLine) {
        syncPendingRequests();
      }
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const queueRequest = (requestData: Partial<HelpRequestData>) => {
    const newQueue = [...pendingSyncs, { ...requestData, queuedAt: new Date().toISOString() }];
    setPendingSyncs(newQueue);
    localStorage.setItem("civic_hero_offline_queue", JSON.stringify(newQueue));
  };

  const syncPendingRequests = async () => {
    const stored = localStorage.getItem("civic_hero_offline_queue");
    if (!stored) return;
    
    const queue = JSON.parse(stored);
    if (queue.length === 0) return;

    let syncedCount = 0;
    const remainingQueue = [...queue];

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        await addDoc(collection(db, "requests"), {
          ...item,
          status: "pending",
          createdAt: serverTimestamp(),
          isOfflineSynced: true // tag for analytics
        });
        syncedCount++;
        remainingQueue.shift(); // remove from queue if successful
      } catch (e) {
        console.error("Failed to sync offline item:", e);
        break; // Stop syncing if we hit a network error again
      }
    }

    setPendingSyncs(remainingQueue);
    localStorage.setItem("civic_hero_offline_queue", JSON.stringify(remainingQueue));
    
    if (syncedCount > 0) {
      console.log(`Successfully synced ${syncedCount} offline requests`);
    }
  };

  return {
    isOffline,
    pendingSyncs,
    queueRequest,
    syncPendingRequests
  };
};
