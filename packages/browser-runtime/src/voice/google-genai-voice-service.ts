import { GoogleGenAI } from "@google/genai";
import type { VoiceService, VoiceSynthesisConfig } from "./types.js";

export interface GenaiVoiceServiceOptions {
  apiKey: string;
  sttModel?: string;
  ttsModel?: string;
}

export function createGenaiVoiceService(
  options: GenaiVoiceServiceOptions,
): VoiceService {
  const client = new GoogleGenAI({ apiKey: options.apiKey });
  const sttModel = options.sttModel ?? "gemini-2.5-flash";
  const ttsModel = options.ttsModel ?? "gemini-2.5-flash-preview-tts";

  return {
    async transcribe(audioBlob: Blob, language?: string): Promise<string> {
      const arrayBuffer = await audioBlob.arrayBuffer();
      const base64Audio = arrayBufferToBase64(arrayBuffer);
      const mimeType = audioBlob.type || "audio/webm";

      const langHint = language ? ` The audio is in ${language}.` : "";

      const response = await client.models.generateContent({
        model: sttModel,
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Audio,
                },
              },
              {
                text: `Transcribe the following audio accurately. Return only the transcribed text, nothing else.${langHint}`,
              },
            ],
          },
        ],
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error("No transcription returned from the model");
      }
      return text;
    },

    async synthesize(
      text: string,
      config?: VoiceSynthesisConfig,
    ): Promise<Blob> {
      const voiceName = config?.voiceName ?? "Kore";
      const speed = config?.speed ?? 1.0;

      const response = await client.models.generateContent({
        model: ttsModel,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Read the following text aloud naturally at ${speed}x speed using the voice style "${voiceName}":\n\n${text}`,
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
        },
      });

      const audioPart = response.candidates?.[0]?.content?.parts?.find(
        (part: { inlineData?: { mimeType?: string; data?: string } }) =>
          part.inlineData?.mimeType?.startsWith("audio/"),
      );

      if (!audioPart?.inlineData?.data) {
        throw new Error("No audio data returned from TTS model");
      }

      const binaryData = base64ToArrayBuffer(audioPart.inlineData.data);
      const mimeType = audioPart.inlineData.mimeType ?? "audio/mp3";
      return new Blob([binaryData], { type: mimeType });
    },
  };
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 8192;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(chunks.join(""));
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
