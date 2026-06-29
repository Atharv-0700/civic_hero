import { collection, getDocs, query, Timestamp, where } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { calculateDistance } from "../lib/utils";
import { RequestDocument } from "../types";

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  similarityScore: number;
  existingRequest?: RequestDocument & { distanceMeters: number };
  reasoning?: string;
}

const tokenize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);

const calculateTextSimilarity = (left: string, right: string) => {
  const leftTokens = new Set(tokenize(left));
  const rightTokens = new Set(tokenize(right));

  if (!leftTokens.size || !rightTokens.size) return 0;

  const overlap = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  const union = new Set([...leftTokens, ...rightTokens]).size;
  return overlap / union;
};

export const checkForDuplicateSOS = async (
  latitude: number,
  longitude: number,
  description: string,
  category: string
): Promise<DuplicateCheckResult> => {
  try {
    const recentWindow = Timestamp.fromDate(new Date(Date.now() - 15 * 60 * 1000));
    const recentRequestsQuery = query(
      collection(db, "requests"),
      where("createdAt", ">=", recentWindow)
    );

    const snapshot = await getDocs(recentRequestsQuery);
    let bestMatch: (RequestDocument & { distanceMeters: number }) | null = null;
    let bestSimilarity = 0;

    snapshot.forEach((docSnap) => {
      const request = { id: docSnap.id, ...docSnap.data() } as RequestDocument;
      if (request.status === "completed" || request.status === "cancelled") return;

      const distanceMeters = calculateDistance(latitude, longitude, request.latitude, request.longitude) * 1000;
      if (distanceMeters > 100) return;

      const categoryBoost = request.category === category ? 0.1 : 0;
      const similarity = Math.min(1, calculateTextSimilarity(description, request.description) + categoryBoost);

      if (similarity > bestSimilarity) {
        bestSimilarity = similarity;
        bestMatch = { ...request, distanceMeters };
      }
    });

    if (!bestMatch || bestSimilarity < 0.8) {
      return { isDuplicate: false, similarityScore: bestSimilarity };
    }

    return {
      isDuplicate: true,
      similarityScore: bestSimilarity,
      existingRequest: bestMatch,
      reasoning: "A similar active emergency was reported within 100 meters in the last 15 minutes."
    };
  } catch (error) {
    console.error("Duplicate check failed:", error);
    return { isDuplicate: false, similarityScore: 0 };
  }
};
