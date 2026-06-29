import { collection, doc, getDoc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { calculateDistance } from "../lib/utils";
import { SafetyAnalysis, SafetyFactor } from "../types/advanced.types";

interface AnalyzeSafetyInput {
  requestId: string;
  requestLatitude: number;
  requestLongitude: number;
  requestCategory: string;
  requestUrgency: string;
  requestCreatedAt?: any;
  heroLatitude: number;
  heroLongitude: number;
  heroId?: string;
}

const calculateRiskBaseScore = (
  urgency: string,
  category: string,
  distance: number,
  timeOfDay: "Day" | "Night",
  nearbyHeroesCount: number
) => {
  let score = 20;

  if (urgency === "critical") score += 30;
  if (urgency === "high") score += 20;

  if (["fire", "accident", "violence", "rescue", "emergency"].includes(category)) {
    score += 20;
  }

  if (distance > 10) score += 10;
  if (timeOfDay === "Night") score += 15;
  if (nearbyHeroesCount <= 1) score += 15;

  return Math.min(100, score);
};

const getRequestDate = (createdAt?: any) => {
  if (createdAt?.toDate) return createdAt.toDate();
  if (createdAt?.seconds) return new Date(createdAt.seconds * 1000);
  return new Date();
};

export const analyzeSafety = async (input: AnalyzeSafetyInput): Promise<SafetyAnalysis | null> => {
  try {
    const {
      requestId,
      requestLatitude,
      requestLongitude,
      requestCategory,
      requestUrgency,
      requestCreatedAt,
      heroLatitude,
      heroLongitude
    } = input;

    const requestRef = doc(db, "requests", requestId);
    const requestSnap = await getDoc(requestRef);

    if (requestSnap.exists() && requestSnap.data().aiSafetyAnalysis) {
      return requestSnap.data().aiSafetyAnalysis as SafetyAnalysis;
    }

    const requestTitle = requestSnap.exists() ? requestSnap.data().title || "Emergency request" : "Emergency request";
    const distance = calculateDistance(requestLatitude, requestLongitude, heroLatitude, heroLongitude);
    const requestDate = getRequestDate(requestCreatedAt);
    const timeOfDay: "Day" | "Night" = requestDate.getHours() < 6 || requestDate.getHours() > 19 ? "Night" : "Day";

    const heroesQuery = query(
      collection(db, "users"),
      where("role", "==", "hero"),
      where("isAvailable", "==", true)
    );
    const heroesSnap = await getDocs(heroesQuery);
    let nearbyHeroesCount = 0;

    heroesSnap.forEach((heroDoc) => {
      const hero = heroDoc.data();
      if (!hero.latitude || !hero.longitude) return;

      const heroDistance = calculateDistance(requestLatitude, requestLongitude, hero.latitude, hero.longitude);
      if (heroDistance < 5) nearbyHeroesCount += 1;
    });

    const baseRiskScore = calculateRiskBaseScore(
      requestUrgency,
      requestCategory,
      distance,
      timeOfDay,
      nearbyHeroesCount
    );

    const prompt = `You are an AI Safety Officer for Civic Hero.
Analyze the risk for a responding hero.

Context:
Request: ${requestTitle} (${requestCategory}, ${requestUrgency})
Distance: ${distance.toFixed(1)} km
Time: ${timeOfDay}
Nearby available heroes: ${nearbyHeroesCount}
Calculated base risk score: ${baseRiskScore}/100

Respond ONLY in valid JSON matching this structure:
{
  "riskLevel": "Low" | "Medium" | "High",
  "recommendation": "One sentence specific safety recommendation",
  "requiresPairing": true | false
}`;

    const response = await fetch("/api/gemini-generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });

    if (!response.ok) throw new Error("Server error");

    const parsed = await response.json();
    const riskLevel = String(parsed.riskLevel || "").toLowerCase();
    const level: SafetyAnalysis["level"] =
      riskLevel.includes("high")
        ? "high"
        : riskLevel.includes("medium")
        ? "medium"
        : "low";

    const factors: SafetyFactor[] = [
      {
        factor: "time_of_day",
        impact: timeOfDay === "Night" ? "negative" : "positive",
        description: timeOfDay === "Night" ? "The request was created during night hours." : "The request was created during daylight hours."
      },
      {
        factor: "nearby_heroes",
        impact: nearbyHeroesCount <= 1 ? "negative" : "positive",
        description: nearbyHeroesCount <= 1 ? "Few available heroes are near the incident." : `${nearbyHeroesCount} available heroes are within 5 km.`
      },
      {
        factor: "urgency",
        impact: requestUrgency === "critical" || requestUrgency === "high" ? "negative" : "positive",
        description: `The request is marked as ${requestUrgency} priority.`
      }
    ];

    const analysis: SafetyAnalysis = {
      level,
      score: baseRiskScore,
      factors,
      recommendation: parsed.recommendation || "Proceed with standard caution.",
      shouldPairWithHero: Boolean(parsed.requiresPairing) || baseRiskScore > 70,
      generatedAt: new Date().toISOString()
    };

    if (requestSnap.exists()) {
      await updateDoc(requestRef, { aiSafetyAnalysis: analysis });
    }

    return analysis;
  } catch (error) {
    console.error("Failed to generate safety analysis:", error);
    return null;
  }
};
