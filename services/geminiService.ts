
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { LandmarkIdentity, LandmarkHistory, VoiceName } from "../types";

const API_KEY = process.env.API_KEY || "";

const getAiClient = () => {
  if (!API_KEY) throw new Error("API Key is not configured.");
  return new GoogleGenAI({ apiKey: API_KEY });
};

export const identifyLandmark = async (base64Image: string): Promise<LandmarkIdentity> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image.split(',')[1] || base64Image,
          },
        },
        {
          text: "Identify the landmark in this image. Provide the common name, city/country location, and a confidence score (0-1). Respond in JSON format.",
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          location: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
        },
        required: ["name", "location", "confidence"],
      },
    },
  });

  return JSON.parse(response.text);
};

export const fetchLandmarkHistory = async (identity: LandmarkIdentity): Promise<LandmarkHistory> => {
  const ai = getAiClient();
  const prompt = `Research the landmark "${identity.name}" in "${identity.location}". 
  Provide a detailed historical overview, 3-5 surprising fun facts, and a short 3-4 sentence narrative script intended for a guided audio tour.
  Use Google Search for grounding to ensure up-to-date and accurate facts.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          funFacts: { type: Type.ARRAY, items: { type: Type.STRING } },
          narrativeScript: { type: Type.STRING },
        },
        required: ["description", "funFacts", "narrativeScript"],
      },
    },
  });

  const rawText = response.text;
  const parsed = JSON.parse(rawText);
  
  // Extract sources from grounding metadata
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const sources = groundingChunks
    .filter((chunk: any) => chunk.web)
    .map((chunk: any) => ({
      title: chunk.web.title,
      uri: chunk.web.uri,
    }));

  return { ...parsed, sources };
};

export const generateNarration = async (text: string): Promise<Uint8Array> => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Speak warmly and professionally like a luxury tour guide: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: VoiceName.Zephyr },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio data received.");

  const binaryString = atob(base64Audio);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

// Helper for PCM Decoding
export async function decodeAudio(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const numChannels = 1;
  const sampleRate = 24000;
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
