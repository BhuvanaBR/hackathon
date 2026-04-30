import { ai } from '../lib/gemini';
import { Type } from "@google/genai";

export const aiService = {
  async summarizeComplaint(text: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Summarize the following grievance report from a citizen. Extract the core issue, category, and urgency level (Low, Medium, High). 
        
        Text: ${text}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              category: { type: Type.STRING },
              urgency: { type: Type.STRING },
              keywords: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["summary", "category", "urgency"]
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      console.error("AI Summarization failed:", error);
      return null;
    }
  },

  async clusterComplaints(complaints: any[]) {
    if (complaints.length < 2) return [];
    
    try {
      const texts = complaints.map(c => `ID:${c.id} - ${c.text}`).join('\n');
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Group the following complaints into logical clusters. Each cluster should represent a single systemic issue (e.g., "Frequent power cuts in Ward 4").
        
        Complaints:
        ${texts}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                complaintIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                reason: { type: Type.STRING }
              },
              required: ["title", "complaintIds"]
            }
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      console.error("AI Clustering failed:", error);
      return [];
    }
  },

  async transcribeAudio(base64Audio: string, language: string = "auto") {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview", 
        contents: {
          parts: [
            { text: `You are a high-precision linguistic AI specialized in the diverse regional dialects of India.
            
            DIALECT FOCUS:
            - Primary: Mysuru-Karnataka belt (Old Mysore Kannada).
            - Secondary: Rural Hindi (Bhojpuri/Maithili influence), Indian English.
            
            TASK: 
            1. Transcribe the grievance report from the citizen.
            2. Language Handling: Expect heavy code-switching. Transcribe the literal speech even if mixed.
            3. Regional Vocabulary: Correctly identify terms like 'Kaluve' (open drain), 'Borewell', 'Fair Price Shop', 'PDS', 'Ration Card', 'Transformers'.
            4. Acoustic Robustness: Implement extreme noise filtering. Ignore:
               - Rural background (tractors, livestock, temple bells).
               - Technical noise (wind, mic rubbing, high-frequency hiss).
               - Focus purely on the mid-range human vocal frequencies.
            5. Analysis: Perform sentiment analysis and urgency detection based on the distress level in the voice and keywords.
            
            JSON OUTPUT FORMAT:
            {
              "transcription": "Literal transcription in the original script(s)",
              "translation": "Accurate English translation",
              "language": "Detected primary language and mix details",
              "detected_sentiment": "Sentiment scale: Excited, Angry, Calm, Distressed",
              "urgency_marker": "Boolean: true if there is an immediate threat to life, property, or sanitation"
            }` },
            { inlineData: { data: base64Audio, mimeType: "audio/wav" } }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcription: { type: Type.STRING },
              translation: { type: Type.STRING },
              language: { type: Type.STRING },
              detected_sentiment: { type: Type.STRING },
              urgency_marker: { type: Type.BOOLEAN }
            },
            required: ["transcription", "translation", "language", "detected_sentiment", "urgency_marker"]
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      console.error("AI Transcription failed:", error);
      return null;
    }
  }
};
