import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAudioPlayer } from "./audio-player.js";

let mockAudioInstance: {
  play: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  src: string;
  onended: (() => void) | null;
  onerror: (() => void) | null;
};

function createMockAudioInstance() {
  mockAudioInstance = {
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    src: "",
    onended: null,
    onerror: null,
  };
  return mockAudioInstance;
}

const mockCreateObjectURL = vi.fn(() => "blob:mock-url");
const mockRevokeObjectURL = vi.fn();

vi.stubGlobal("URL", {
  createObjectURL: mockCreateObjectURL,
  revokeObjectURL: mockRevokeObjectURL,
});

// Use a proper class to mock Audio (must be callable with `new`)
class MockAudio {
  play = vi.fn().mockResolvedValue(undefined);
  pause = vi.fn();
  src = "";
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(_url?: string) {
    const instance = createMockAudioInstance();
    this.play = instance.play;
    this.pause = instance.pause;
    this.src = _url ?? "";
    // Wire up so test can access via mockAudioInstance
    Object.assign(mockAudioInstance, this);
    // Also make the instance reference point to this
    mockAudioInstance = this;
  }
}

vi.stubGlobal("Audio", MockAudio);

describe("AudioPlayer", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockCreateObjectURL.mockReturnValue("blob:mock-url");
    // Reset MockAudio prototype methods
    MockAudio.prototype.play = vi.fn().mockResolvedValue(undefined);
    MockAudio.prototype.pause = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should play an audio blob and resolve when ended", async () => {
    const player = createAudioPlayer();
    const blob = new Blob(["audio"], { type: "audio/mp3" });

    const playPromise = player.play(blob);

    expect(player.isPlaying()).toBe(true);

    // Simulate audio ended
    mockAudioInstance.onended?.();

    await playPromise;
    expect(player.isPlaying()).toBe(false);
    expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("should reject on playback error", async () => {
    const player = createAudioPlayer();
    const blob = new Blob(["audio"], { type: "audio/mp3" });

    const playPromise = player.play(blob);

    // Simulate error
    mockAudioInstance.onerror?.();

    await expect(playPromise).rejects.toThrow("Audio playback failed");
    expect(player.isPlaying()).toBe(false);
  });

  it("should stop current playback when stop is called", async () => {
    const player = createAudioPlayer();
    const blob = new Blob(["audio"], { type: "audio/mp3" });

    player.play(blob).catch(() => {
      // Expected - we're stopping it
    });

    player.stop();

    expect(player.isPlaying()).toBe(false);
    expect(mockAudioInstance.pause).toHaveBeenCalled();
    expect(mockRevokeObjectURL).toHaveBeenCalled();
  });

  it("should stop previous playback when a new play is called", async () => {
    const player = createAudioPlayer();
    const blob1 = new Blob(["audio1"], { type: "audio/mp3" });
    const blob2 = new Blob(["audio2"], { type: "audio/mp3" });

    // Start first play (don't await)
    player.play(blob1).catch(() => {
      // Expected - new play interrupts
    });

    const firstAudio = mockAudioInstance;

    // Start second play - should stop the first
    const secondPromise = player.play(blob2);
    mockAudioInstance.onended?.();
    await secondPromise;

    expect(firstAudio.pause).toHaveBeenCalled();
  });

  it("should report isPlaying correctly", async () => {
    const player = createAudioPlayer();

    expect(player.isPlaying()).toBe(false);

    const blob = new Blob(["audio"], { type: "audio/mp3" });
    player.play(blob).catch(() => {});

    expect(player.isPlaying()).toBe(true);

    player.stop();
    expect(player.isPlaying()).toBe(false);
  });

  it("should handle stop when nothing is playing", () => {
    const player = createAudioPlayer();
    // Should not throw
    player.stop();
    expect(player.isPlaying()).toBe(false);
  });
});
