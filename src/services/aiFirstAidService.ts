import { doc, getDoc, updateDoc, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase/config";
import { FirstAidInstructions } from "../types/advanced.types";

export const generateFirstAid = async (
  requestId: string,
  title: string,
  description: string,
  category: string,
  urgency: string
): Promise<FirstAidInstructions | null> => {
  try {
    const reqRef = doc(db, "requests", requestId);
    const reqSnap = await getDoc(reqRef);

    if (reqSnap.exists() && reqSnap.data().aiFirstAid) {
      return reqSnap.data().aiFirstAid as FirstAidInstructions;
    }

    const prompt = `You are an emergency first aid AI assistant trained on WHO and Red Cross guidelines.
Generate first aid instructions for the described emergency.
Respond ONLY in valid JSON — no markdown, no backticks.

Emergency Context:
Title: ${title}
Description: ${description}
Category: ${category}
Urgency: ${urgency}

Expected JSON output format exactly matching this structure:
{
  "category": "emergency category name",
  "dos": ["step 1", "step 2"],
  "donts": ["do not do X"],
  "warningSigns": ["sign 1"],
  "whenToCallEmergency": ["condition 1"],
  "disclaimer": "These are general guidelines. Call 108 immediately for life-threatening emergencies."
}`;

    const res = await fetch("/api/gemini-generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });

    if (!res.ok) throw new Error("Server error");
    
    const parsed = await res.json();
    
    const firstAid: FirstAidInstructions = {
      category: parsed.category || category,
      dos: parsed.dos || [],
      donts: parsed.donts || [],
      warningSigns: parsed.warningSigns || [],
      whenToCallEmergency: parsed.whenToCallEmergency || [],
      disclaimer: parsed.disclaimer || "These are general guidelines. Call 108 immediately for life-threatening emergencies.",
      generatedAt: Timestamp.now()
    };

    if (reqSnap.exists()) {
      await updateDoc(reqRef, { aiFirstAid: firstAid });
    }

    return firstAid;
  } catch (error) {
    console.error("Failed to generate first aid:", error);
    return null;
  }
};
