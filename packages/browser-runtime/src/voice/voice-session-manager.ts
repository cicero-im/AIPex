import type {
  AudioPlayer,
  AudioRecorder,
  VoiceSessionManager as IVoiceSessionManager,
  VoiceService,
  VoiceSessionState,
  VoiceSynthesisConfig,
} from "./types.js";

export interface VoiceSessionManagerOptions {
  recorder: AudioRecorder;
  player: AudioPlayer;
  voiceService: VoiceService;
  sttLanguage?: string;
  ttsConfig?: VoiceSynthesisConfig;
  onStateChange?: (state: VoiceSessionState) => void;
}

export function createVoiceSessionManager(
  options: VoiceSessionManagerOptions,
): IVoiceSessionManager {
  const { recorder, player, voiceService, onStateChange } = options;
  let state: VoiceSessionState = "idle";

  function setState(newState: VoiceSessionState) {
    state = newState;
    onStateChange?.(newState);
  }

  return {
    async startRecording(): Promise<void> {
      if (state !== "idle") {
        throw new Error(`Cannot start recording in state: ${state}`);
      }
      await recorder.start();
      setState("recording");
    },

    async stopRecording(): Promise<string> {
      if (state !== "recording") {
        throw new Error(`Cannot stop recording in state: ${state}`);
      }

      const audioBlob = await recorder.stop();
      setState("transcribing");

      try {
        const text = await voiceService.transcribe(
          audioBlob,
          options.sttLanguage,
        );
        setState("waiting_for_response");
        return text;
      } catch (error) {
        setState("idle");
        throw error;
      }
    },

    async speakResponse(text: string): Promise<void> {
      if (state !== "idle" && state !== "waiting_for_response") {
        throw new Error(`Cannot speak response in state: ${state}`);
      }
      setState("speaking_response");
      try {
        const audioBlob = await voiceService.synthesize(
          text,
          options.ttsConfig,
        );
        await player.play(audioBlob);
      } finally {
        setState("idle");
      }
    },

    cancelAll(): void {
      if (recorder.isRecording()) {
        recorder.cancel();
      }
      if (player.isPlaying()) {
        player.stop();
      }
      setState("idle");
    },

    getState(): VoiceSessionState {
      return state;
    },
  };
}
