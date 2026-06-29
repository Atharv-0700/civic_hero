import { VoiceSOSResult } from "../types/advanced.types";

export const analyzeVoiceTranscript = async (transcript: string): Promise<VoiceSOSResult> => {
  try {
    const prompt = `You are an AI analyzing a voice transcript from a person in distress using the Civic Hero app's Voice SOS feature.
Your job is to extract key information and classify the emergency.

Transcript: "${transcript}"

Respond ONLY in valid JSON matching this structure:
{
  "title": "A short, urgent title (e.g., Medical Emergency - Heart Attack)",
  "description": "A clear, concise summary of what is happening based on the transcript.",
  "category": "emergency" | "medicine" | "disaster_relief" | "civic_issue" | "other",
  "severity": "low" | "medium" | "high" | "critical",
  "requiredResources": ["resource 1", "resource 2"],
  "confidence": 0-100,
  "isSOS": true,
  "extractedKeywords": ["keyword1", "keyword2"]
}`;

    const res = await fetch("/api/gemini-generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });

    if (!res.ok) throw new Error("Server error");
    
    const parsed = await res.json();
    
    return {
      transcript,
      title: parsed.title || "Voice SOS Alert",
      description: parsed.description || transcript,
      category: parsed.category || "emergency",
      severity: parsed.severity || "critical",
      requiredResources: parsed.requiredResources || parsed.extractedKeywords || [],
      isSOS: true,
      confidence: parsed.confidence || 85,
      extractedKeywords: parsed.extractedKeywords || []
    };
  } catch (error) {
    console.error("Failed to analyze voice SOS:", error);
    return {
      transcript,
      title: "Emergency Voice Alert",
      description: transcript,
      category: "emergency",
      severity: "critical",
      requiredResources: [],
      isSOS: true,
      confidence: 60,
      extractedKeywords: []
    };
  }
};
