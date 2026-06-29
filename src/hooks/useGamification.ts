import { useState, useEffect, useRef } from "react";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { useApp } from "../contexts/AppContext";

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  pointValue: number;
}

export const useGamification = () => {
  const { userDoc, updateProfile } = useApp();
  const [recentBadge, setRecentBadge] = useState<Badge | null>(null);
  const previousPointsRef = useRef<number>(userDoc?.heroPoints || 0);

  useEffect(() => {
    if (userDoc && userDoc.heroPoints !== undefined) {
      if (userDoc.heroPoints > previousPointsRef.current) {
        checkMilestones(userDoc.heroPoints);
      }
      previousPointsRef.current = userDoc.heroPoints;
    }
  }, [userDoc?.heroPoints]);

  const awardPoints = async (points: number, reason: string) => {
    if (!userDoc || userDoc.role !== "hero") return;

    const currentPoints = userDoc.heroPoints || 0;
    const newPoints = currentPoints + points;

    await updateProfile({ heroPoints: newPoints });
  };

  const checkMilestones = async (points: number) => {
    if (!userDoc) return;
    const currentBadges = userDoc.badges || [];
    
    const possibleBadges: Badge[] = [
      { id: "first_rescue", name: "First Rescue", description: "Completed your first request.", icon: "Star", pointValue: 50 },
      { id: "silver_hero", name: "Silver Sentinel", description: "Reached 500 points.", icon: "Shield", pointValue: 500 },
      { id: "gold_hero", name: "Golden Guardian", description: "Reached 1500 points.", icon: "Trophy", pointValue: 1500 }
    ];

    for (const badge of possibleBadges) {
      if (points >= badge.pointValue && !currentBadges.includes(badge.id)) {
        await awardBadge(badge);
      }
    }
  };

  const awardBadge = async (badge: Badge) => {
    if (!userDoc) return;
    await updateDoc(doc(db, "users", userDoc.uid), {
      badges: arrayUnion(badge.id)
    });
    setRecentBadge(badge);
  };

  const clearRecentBadge = () => setRecentBadge(null);

  return {
    awardPoints,
    awardBadge,
    recentBadge,
    clearRecentBadge
  };
};
