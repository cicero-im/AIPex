import { describe, expect, it } from "vitest";

/**
 * Smoke test — verifies the voice module's public API can be imported
 * and that trivial calls on pure functions succeed. This catches build
 * breakage, missing exports, and import-time errors without requiring
 * any mocks or fakes.
 */
describe("voice module smoke test", () => {
  it("should export all public API symbols", async () => {
    const voice = await import("./index.js");

    // Factory functions
    expect(typeof voice.createAudioPlayer).toBe("function");
    expect(typeof voice.createAudioRecorder).toBe("function");
    expect(typeof voice.createGenaiVoiceService).toBe("function");
    expect(typeof voice.createVoiceSessionManager).toBe("function");

    // Pure utility functions
    expect(typeof voice.checkSensitiveField).toBe("function");
    expect(typeof voice.filterSensitiveLabels).toBe("function");

    // Constants
    expect(voice.DEFAULT_VOICE_SETTINGS).toBeDefined();
    expect(voice.DEFAULT_VOICE_SETTINGS.voiceMode).toBe("off");
  });

  it("should call pure functions without error", async () => {
    const { checkSensitiveField, filterSensitiveLabels } = await import(
      "./index.js"
    );

    const result = checkSensitiveField("Social Security Number");
    expect(result.isSensitive).toBe(true);
    expect(result.reason).toBeDefined();

    const safe = checkSensitiveField("First Name");
    expect(safe.isSensitive).toBe(false);

    const filtered = filterSensitiveLabels([
      "Name",
      "SSN",
      "Email",
      "Bank Account",
    ]);
    expect(filtered.length).toBe(2);
  });
});
