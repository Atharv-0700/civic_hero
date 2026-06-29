import { doc, getDoc, updateDoc, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { ResourceRecommendation } from "../types/advanced.types";

export const generateResourceRecommendation = async (
  requestId: string,
  title: string,
  description: string,
  category: string,
  urgency: string,
  address: string
): Promise<ResourceRecommendation | null> => {
  try {
    const reqRef = doc(db, "requests", requestId);
    const reqSnap = await getDoc(reqRef);

    if (reqSnap.exists() && reqSnap.data().aiResources) {
      const cached = reqSnap.data().aiResources as ResourceRecommendation;
      // if cached within last 30 mins, return it
      const generatedAt = cached.generatedAt?.toDate?.() || new Date(0);
      if (Date.now() - generatedAt.getTime() < 30 * 60 * 1000) {
        return cached;
      }
    }

    const prompt = `You are a field operations coordinator for emergency response.
Analyze this community help request and provide specific resource recommendations.
Respond ONLY in valid JSON.

Context:
Title: ${title}
Description: ${description}
Category: ${category}
Urgency: ${urgency}
Location: ${address}

Expected JSON output format exactly matching this structure:
{
  "requiredSupplies": ["specific item 1", "specific item 2"],
  "requiredSkills": ["skill 1", "skill 2"],
  "estimatedResponders": 2,
  "estimatedTime": "30 minutes",
  "urgencyRationale": "one sentence why this urgency level",
  "nearestResources": ["Hospital near ${address}", "Pharmacy"],
  "specialInstructions": "any special note for responding hero"
}`;

    const res = await fetch("/api/gemini-generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });

    if (!res.ok) throw new Error("Server error");
    
    const parsed = await res.json();
    
    const rec: ResourceRecommendation & { nearestResources: string[], estimatedTime: string, specialInstructions: string } = {
      requiredSupplies: parsed.requiredSupplies || [],
      requiredSkills: parsed.requiredSkills || [],
      estimatedResponders: parsed.estimatedResponders || 1,
      urgencyRationale: parsed.urgencyRationale || "Standard protocol",
      generatedAt: Timestamp.now(),
      nearestResources: parsed.nearestResources || [],
      estimatedTime: parsed.estimatedTime || "Unknown",
      specialInstructions: parsed.specialInstructions || ""
    };

    if (reqSnap.exists()) {
      await updateDoc(reqRef, { aiResources: rec });
    }

    return rec;
  } catch (error) {
    console.error("Failed to generate resource recommendation:", error);
    return null;
  }
};
