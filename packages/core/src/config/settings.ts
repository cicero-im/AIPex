import type { AIProviderKey } from "./ai-providers.js";

export type ProviderType = "google" | "openai" | "claude";

export type VoiceMode = "off" | "send" | "receive" | "both";

export interface VoiceSettings {
  voiceMode: VoiceMode;
  ttsVoice?: string;
  ttsSpeed?: number;
  sttLanguage?: string;
  autoStopSilence?: number;
  autoPlayResponses?: boolean;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  voiceMode: "off",
  ttsVoice: "Kore",
  ttsSpeed: 1.0,
  sttLanguage: "en-US",
  autoStopSilence: 3,
  autoPlayResponses: true,
};

export interface CustomModelConfig {
  id: string;
  name?: string;
  providerType: ProviderType;
  aiHost?: string;
  aiToken: string;
  aiModel: string;
  enabled: boolean;
}

export interface AppSettings {
  aiProvider?: AIProviderKey;
  aiHost?: string;
  aiToken?: string;
  aiModel?: string;
  /**
   * Preferred default model for new sessions (does not affect runtime selection)
   */
  defaultModel?: string;
  language?: string;
  theme?: string;
  byokEnabled?: boolean;
  dataSharingEnabled?: boolean;
  /**
   * Global toggle for BYOK/provider usage
   */
  providerEnabled?: boolean;
  /**
   * Provider type for current BYOK selection
   */
  providerType?: ProviderType;
  /**
   * Multiple BYOK custom model configurations
   */
  customModels?: CustomModelConfig[];
  voice?: VoiceSettings;
  onboardingCompleted?: boolean;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  aiProvider: "openai",
  language: "en",
  theme: "system",
  providerType: "openai",
  providerEnabled: false,
  defaultModel: undefined,
  customModels: [],
  voice: DEFAULT_VOICE_SETTINGS,
};
