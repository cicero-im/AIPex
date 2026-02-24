import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAudioRecorder } from "./audio-recorder.js";

const mockTrack = { stop: vi.fn() };
const mockStream = {
  getTracks: vi.fn(() => [mockTrack]),
};

const mockGetUserMedia = vi.fn().mockResolvedValue(mockStream);

interface MockMediaRecorderInstance {
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  ondataavailable: ((event: { data: Blob }) => void) | null;
  onstop: (() => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  mimeType: string;
  state: string;
}

let mockMediaRecorderInstance: MockMediaRecorderInstance;

class MockMediaRecorder {
  static isTypeSupported = (_t: string) => true;

  start = vi.fn();
  stop = vi.fn();
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  mimeType = "audio/webm";
  state = "inactive";

  constructor() {
    mockMediaRecorderInstance = this;
  }
}

vi.stubGlobal("navigator", {
  mediaDevices: { getUserMedia: mockGetUserMedia },
});
vi.stubGlobal("MediaRecorder", MockMediaRecorder);

describe("AudioRecorder", () => {
  beforeEach(() => {
    mockTrack.stop.mockClear();
    mockGetUserMedia.mockReset();
    mockGetUserMedia.mockResolvedValue(mockStream);
    mockStream.getTracks.mockReturnValue([mockTrack]);
  });

  it("should start recording and request microphone access", async () => {
    const recorder = createAudioRecorder();

    await recorder.start();

    expect(mockGetUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(mockMediaRecorderInstance.start).toHaveBeenCalled();
    expect(recorder.isRecording()).toBe(true);
  });

  it("should throw if start is called while already recording", async () => {
    const recorder = createAudioRecorder();
    await recorder.start();

    await expect(recorder.start()).rejects.toThrow("Already recording");
  });

  it("should stop recording and return a blob", async () => {
    const recorder = createAudioRecorder();
    await recorder.start();

    // Simulate data available
    const testBlob = new Blob(["audio data"], { type: "audio/webm" });
    mockMediaRecorderInstance.ondataavailable?.({ data: testBlob });

    // Stop - simulate the onstop callback
    mockMediaRecorderInstance.stop.mockImplementation(() => {
      mockMediaRecorderInstance.onstop?.();
    });

    const result = await recorder.stop();

    expect(result).toBeInstanceOf(Blob);
    expect(recorder.isRecording()).toBe(false);
    expect(mockTrack.stop).toHaveBeenCalled();
  });

  it("should throw if stop is called when not recording", async () => {
    const recorder = createAudioRecorder();

    await expect(recorder.stop()).rejects.toThrow("Not recording");
  });

  it("should cancel recording and clean up resources", async () => {
    const recorder = createAudioRecorder();
    await recorder.start();

    recorder.cancel();

    expect(recorder.isRecording()).toBe(false);
    expect(mockTrack.stop).toHaveBeenCalled();
  });

  it("should handle getUserMedia rejection gracefully", async () => {
    mockGetUserMedia.mockRejectedValue(
      new DOMException("Permission denied", "NotAllowedError"),
    );

    const recorder = createAudioRecorder();

    await expect(recorder.start()).rejects.toThrow("Permission denied");
    expect(recorder.isRecording()).toBe(false);
  });

  it("should report isRecording correctly through lifecycle", async () => {
    const recorder = createAudioRecorder();

    expect(recorder.isRecording()).toBe(false);

    await recorder.start();
    expect(recorder.isRecording()).toBe(true);

    mockMediaRecorderInstance.stop.mockImplementation(() => {
      mockMediaRecorderInstance.onstop?.();
    });

    await recorder.stop();
    expect(recorder.isRecording()).toBe(false);
  });
});
