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

export interface VoiceService {
  transcribe(audioBlob: Blob, language?: string): Promise<string>;
  synthesize(text: string, config?: VoiceSynthesisConfig): Promise<Blob>;
}

export interface VoiceSynthesisConfig {
  voiceName?: string;
  speed?: number;
}

export interface AudioRecorder {
  start(): Promise<void>;
  stop(): Promise<Blob>;
  cancel(): void;
  isRecording(): boolean;
}

export interface AudioPlayer {
  play(audioBlob: Blob): Promise<void>;
  stop(): void;
  isPlaying(): boolean;
}

export type VoiceSessionState =
  | "idle"
  | "recording"
  | "transcribing"
  | "waiting_for_response"
  | "speaking_response";

export interface VoiceSessionManager {
  startRecording(): Promise<void>;
  stopRecording(): Promise<string>;
  speakResponse(text: string): Promise<void>;
  cancelAll(): void;
  getState(): VoiceSessionState;
}
