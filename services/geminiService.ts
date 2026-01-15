
import { GoogleGenAI, Modality } from "@google/genai";
import { VoiceName, VoiceMetadata } from "../types";

const API_KEY = process.env.API_KEY || "";

export const generateHindiVoice = async (
  text: string,
  voiceName: VoiceName = VoiceName.Puck,
  pacing: string = 'medium-slow'
): Promise<string> => {
  if (!API_KEY) throw new Error("API Key not found in environment");

  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const meta = VoiceMetadata[voiceName];
  const gender = meta.gender;
  
  const instruction = `
    PERSONA: You are a professional Indian ${gender} narrator speaking in Hindi.
    
    GUIDELINES:
    - Language: Hindi (with natural Indian accent for any English words).
    - Tone: Calm, confident, and conversational. 
    - Emotion: Neutral to mildly engaging. Sound like a real person explaining something simply.
    - Pacing: ${pacing} speed. This is for an Instagram Reel, so ensure clear articulation and steady flow.
    - Style: Avoid dramatic, motivational, or robotic tones. Keep it pure voice without any background noise.
    
    TEXT TO SPEAK:
    ${text}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: instruction }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  
  if (!base64Audio) {
    throw new Error("No audio data returned from the API");
  }

  return base64Audio;
};

export const transcribeMedia = async (
  base64Data: string,
  mimeType: string
): Promise<string> => {
  if (!API_KEY) throw new Error("API Key not found in environment");

  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          },
          {
            text: "Please provide a high-quality transcription of the speech in this file. Identify the language automatically and return only the transcribed text. Do not include speaker labels unless necessary. If there is no speech, say 'No clear speech detected'."
          }
        ]
      }
    ]
  });

  const text = response.text;
  if (!text) throw new Error("Transcription failed to return text.");
  return text;
};
