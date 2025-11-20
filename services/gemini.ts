import { GoogleGenAI, Type } from "@google/genai";
import { AiReport } from "../types";

const getAiClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeUnusedClasses = async (
  unusedClasses: string[],
  htmlSnippet: string,
  cssSnippet: string
): Promise<AiReport> => {
  const ai = getAiClient();
  const modelId = "gemini-2.5-flash";

  // We truncate snippets to avoid token limits if they are massive
  const truncatedHtml = htmlSnippet.slice(0, 2000);
  const truncatedCss = cssSnippet.slice(0, 2000);
  const classList = unusedClasses.slice(0, 50).join(", "); // Analyze top 50 to save tokens

  const prompt = `
    I have identified the following CSS classes as unused in the provided HTML: [${classList}].
    
    HTML Context (first 2k chars):
    ${truncatedHtml}
    ...

    CSS Context (first 2k chars):
    ${truncatedCss}
    ...

    Please provide a brief analysis. 
    1. Summarize the state of the CSS (bloated, clean, etc.).
    2. For up to 5 key unused classes, explain why they might be there (e.g., "Bootstrap legacy", "Typo of X", "Dynamic state likely unused").
    3. Suggest if they are safe to remove.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A 2-3 sentence summary of the CSS health." },
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  className: { type: Type.STRING },
                  reason: { type: Type.STRING, description: "Potential reason for being unused" },
                  suggestion: { type: Type.STRING, description: "Actionable advice (Remove, Keep, Check JS)" },
                  impact: { type: Type.STRING, enum: ["High", "Medium", "Low"] }
                },
                required: ["className", "reason", "suggestion", "impact"]
              }
            }
          },
          required: ["summary", "insights"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AiReport;
    }
    
    throw new Error("Empty response from Gemini");
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      summary: "Could not generate AI insights at this time. Please verify your API key or try again later.",
      insights: []
    };
  }
};
