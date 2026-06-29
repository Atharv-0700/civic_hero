import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import http from "http";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Generic Gemini Generation Endpoint
app.post("/api/gemini-generate", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: "Prompt is required." });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [{ text: prompt }],
      config: {
        responseMimeType: "application/json",
      },
    });

    const textResult = response.text;
    if (!textResult) throw new Error("No response text");
    
    // Attempt to clean markdown if present
    let cleanText = textResult.replace(/```json/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanText);
    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini generate error:", error);
    res.status(500).json({ error: "Failed to generate content", details: error.message });
  }
});

// API endpoint for analyzing community requests - supports both nested and base paths for seamless Vercel deployment
app.post(["/api/analyze-request", "/analyze-request"], async (req, res) => {
  try {
    const { description, image } = req.body;
    if (!description || typeof description !== "string") {
      res.status(400).json({ error: "Request description is required." });
      return;
    }

    const systemPrompt = `You are an emergency triage AI for a community assistance platform called Civic Hero.
Analyze the following help request and respond ONLY in a valid JSON object matching the requested schema.

Schema structure:
{
  "category": "blood_donation" | "medicine" | "elderly_care" | "emergency" | "student_support" | "civic_issue" | "lost_found" | "volunteering" | "disaster_relief" | "other",
  "urgency": "low" | "medium" | "high" | "critical",
  "urgencyScore": 0-100,
  "summary": "One clear, friendly sentence describing the request",
  "suggestedHelperType": "What kind of volunteer would be ideal",
  "isSOS": true | false,
  "tags": ["tag1", "tag2"],
  "estimatedTime": "How long this might take (e.g., 1 hour, 30 minutes, 2 hours)"
}

If isSOS is true, the request involves immediate danger to life, safety, or critical medical urgency. Be conservative — only mark critical/SOS for genuine emergencies.`;

    const contents: any[] = [
      { text: systemPrompt },
      { text: `Request Description: "${description}"` }
    ];

    if (image) {
      // Expect base64 image data string: "data:image/png;base64,..."
      const match = image.match(/^data:(image\/\w+);base64,(.+)$/);
      if (match) {
        contents.push({
          inlineData: {
            mimeType: match[1],
            data: match[2],
          },
        });
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        responseMimeType: "application/json",
      },
    });

    const textResult = response.text;
    if (!textResult) {
      throw new Error("No response text from Gemini");
    }

    const analysis = JSON.parse(textResult);
    res.json(analysis);
  } catch (error: any) {
    console.error("Gemini analysis error:", error);
    
    // Provide a graceful fallback if the model is overloaded or unavailable
    if (error?.status === 503 || error?.message?.includes("503") || error?.message?.includes("UNAVAILABLE")) {
      console.log("Providing fallback analysis due to high demand...");
      return res.json({
        category: "other",
        urgency: "low",
        urgencyScore: 10,
        summary: req.body.description?.substring(0, 50) + "...",
        suggestedHelperType: "Any volunteer",
        isSOS: false,
        tags: ["help"],
        estimatedTime: "1 hour"
      });
    }

    res.status(500).json({
      error: "Failed to analyze request.",
      details: error.message,
    });
  }
});

// Setup Vite middleware or static serving
async function setupServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: {
          server: httpServer,
        }
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[Civic Hero] Full-stack server running on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  setupServer();
}

export default app;
