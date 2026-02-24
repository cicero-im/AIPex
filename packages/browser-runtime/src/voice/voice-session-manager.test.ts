import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AudioPlayer,
  AudioRecorder,
  VoiceService,
  VoiceSessionState,
} from "./types.js";
import { createVoiceSessionManager } from "./voice-session-manager.js";

function createMockRecorder(): AudioRecorder {
  return {
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi
      .fn()
      .mockResolvedValue(new Blob(["audio"], { type: "audio/webm" })),
    cancel: vi.fn(),
    isRecording: vi.fn().mockReturnValue(false),
  };
}

function createMockPlayer(): AudioPlayer {
  return {
    play: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(),
    isPlaying: vi.fn().mockReturnValue(false),
  };
}

function createMockVoiceService(): VoiceService {
  return {
    transcribe: vi.fn().mockResolvedValue("Hello world"),
    synthesize: vi
      .fn()
      .mockResolvedValue(new Blob(["tts audio"], { type: "audio/mp3" })),
  };
}

describe("VoiceSessionManager", () => {
  let recorder: AudioRecorder;
  let player: AudioPlayer;
  let voiceService: VoiceService;

  beforeEach(() => {
    vi.resetAllMocks();
    recorder = createMockRecorder();
    player = createMockPlayer();
    voiceService = createMockVoiceService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should start in idle state", () => {
    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });
    expect(manager.getState()).toBe("idle");
  });

  it("should transition to recording state on startRecording", async () => {
    const stateChanges: VoiceSessionState[] = [];
    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
      onStateChange: (s) => stateChanges.push(s),
    });

    await manager.startRecording();

    expect(recorder.start).toHaveBeenCalled();
    expect(manager.getState()).toBe("recording");
    expect(stateChanges).toContain("recording");
  });

  it("should throw if startRecording called when not idle", async () => {
    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    await manager.startRecording();

    await expect(manager.startRecording()).rejects.toThrow(
      "Cannot start recording in state: recording",
    );
  });

  it("should complete full voice turn: record → transcribe → response → speak", async () => {
    const stateChanges: VoiceSessionState[] = [];
    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
      sttLanguage: "en-US",
      ttsConfig: { voiceName: "Kore" },
      onStateChange: (s) => stateChanges.push(s),
    });

    // Step 1: Start recording
    await manager.startRecording();
    expect(manager.getState()).toBe("recording");

    // Step 2: Stop recording → transcribe
    const text = await manager.stopRecording();
    expect(text).toBe("Hello world");
    expect(voiceService.transcribe).toHaveBeenCalledWith(
      expect.any(Blob),
      "en-US",
    );
    expect(manager.getState()).toBe("waiting_for_response");

    // Step 3: Speak response
    await manager.speakResponse("I heard you say hello");
    expect(voiceService.synthesize).toHaveBeenCalledWith(
      "I heard you say hello",
      { voiceName: "Kore" },
    );
    expect(player.play).toHaveBeenCalled();
    expect(manager.getState()).toBe("idle");

    // Verify all state transitions
    expect(stateChanges).toEqual([
      "recording",
      "transcribing",
      "waiting_for_response",
      "speaking_response",
      "idle",
    ]);
  });

  it("should throw if stopRecording called when not recording", async () => {
    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    await expect(manager.stopRecording()).rejects.toThrow(
      "Cannot stop recording in state: idle",
    );
  });

  it("should return to idle if transcription fails", async () => {
    (voiceService.transcribe as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Transcription failed"),
    );

    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    await manager.startRecording();
    await expect(manager.stopRecording()).rejects.toThrow(
      "Transcription failed",
    );
    expect(manager.getState()).toBe("idle");
  });

  it("should return to idle if TTS synthesis fails", async () => {
    (voiceService.synthesize as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("TTS failed"),
    );

    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    await manager.startRecording();
    await manager.stopRecording();
    await expect(manager.speakResponse("test")).rejects.toThrow("TTS failed");
    expect(manager.getState()).toBe("idle");
  });

  it("should return to idle if playback fails", async () => {
    (player.play as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Playback blocked"),
    );

    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    await manager.startRecording();
    await manager.stopRecording();
    await expect(manager.speakResponse("test")).rejects.toThrow(
      "Playback blocked",
    );
    expect(manager.getState()).toBe("idle");
  });

  it("should cancel recording and playback on cancelAll", async () => {
    (recorder.isRecording as ReturnType<typeof vi.fn>).mockReturnValue(true);
    (player.isPlaying as ReturnType<typeof vi.fn>).mockReturnValue(true);

    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    manager.cancelAll();

    expect(recorder.cancel).toHaveBeenCalled();
    expect(player.stop).toHaveBeenCalled();
    expect(manager.getState()).toBe("idle");
  });

  it("should not call cancel/stop if not recording/playing", () => {
    (recorder.isRecording as ReturnType<typeof vi.fn>).mockReturnValue(false);
    (player.isPlaying as ReturnType<typeof vi.fn>).mockReturnValue(false);

    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    manager.cancelAll();

    expect(recorder.cancel).not.toHaveBeenCalled();
    expect(player.stop).not.toHaveBeenCalled();
    expect(manager.getState()).toBe("idle");
  });

  it("should throw if speakResponse called during recording", async () => {
    const manager = createVoiceSessionManager({
      recorder,
      player,
      voiceService,
    });

    await manager.startRecording();

    await expect(manager.speakResponse("test")).rejects.toThrow(
      "Cannot speak response in state: recording",
    );
  });

  describe("send-only mode (no TTS)", () => {
    it("should complete after transcription without speaking", async () => {
      const manager = createVoiceSessionManager({
        recorder,
        player,
        voiceService,
      });

      await manager.startRecording();
      const text = await manager.stopRecording();

      expect(text).toBe("Hello world");
      // In send-only mode, the caller simply doesn't call speakResponse
      expect(manager.getState()).toBe("waiting_for_response");
    });
  });

  describe("receive-only mode (no recording, TTS only)", () => {
    it("should speak text without prior recording", async () => {
      const manager = createVoiceSessionManager({
        recorder,
        player,
        voiceService,
      });

      await manager.speakResponse("Read this aloud");

      expect(voiceService.synthesize).toHaveBeenCalledWith(
        "Read this aloud",
        undefined,
      );
      expect(player.play).toHaveBeenCalled();
      expect(manager.getState()).toBe("idle");
    });
  });
});
