import type { AppSettings, VoiceSettings } from "@aipexstudio/aipex-core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoiceSettingsPanel } from "./voice-settings.js";

describe("VoiceSettingsPanel", () => {
  const defaultSettings: AppSettings = {
    aiProvider: "google",
    voice: {
      voiceMode: "off",
      ttsVoice: "Kore",
      ttsSpeed: 1.0,
      sttLanguage: "en-US",
      autoStopSilence: 3,
      autoPlayResponses: true,
    },
  };

  let onUpdate: (voice: VoiceSettings) => void;

  beforeEach(() => {
    vi.resetAllMocks();
    onUpdate = vi.fn() as unknown as (voice: VoiceSettings) => void;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("should render all voice mode options when provider is google", () => {
    render(
      <VoiceSettingsPanel settings={defaultSettings} onUpdate={onUpdate} />,
    );

    expect(screen.getByText("Off")).toBeDefined();
    expect(screen.getByText("Voice Input Only")).toBeDefined();
    expect(screen.getByText("Voice Output Only")).toBeDefined();
    expect(screen.getByText("Full Voice")).toBeDefined();
  });

  it("should show provider warning when not google", () => {
    const settings: AppSettings = { ...defaultSettings, aiProvider: "openai" };
    render(<VoiceSettingsPanel settings={settings} onUpdate={onUpdate} />);

    expect(
      screen.getByText(/Voice features require Google AI provider/),
    ).toBeDefined();
  });

  it("should call onUpdate when voice mode is changed", () => {
    render(
      <VoiceSettingsPanel settings={defaultSettings} onUpdate={onUpdate} />,
    );

    fireEvent.click(screen.getByText("Full Voice"));

    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ voiceMode: "both" }),
    );
  });

  it("should show language selector when send mode is active", () => {
    const settings: AppSettings = {
      ...defaultSettings,
      voice: { ...defaultSettings.voice!, voiceMode: "send" },
    };
    render(<VoiceSettingsPanel settings={settings} onUpdate={onUpdate} />);

    expect(screen.getByLabelText("Speech Language")).toBeDefined();
  });

  it("should show TTS voice selector when receive mode is active", () => {
    const settings: AppSettings = {
      ...defaultSettings,
      voice: { ...defaultSettings.voice!, voiceMode: "receive" },
    };
    render(<VoiceSettingsPanel settings={settings} onUpdate={onUpdate} />);

    expect(screen.getByLabelText(/Voice/)).toBeDefined();
  });

  it("should show auto-play toggle when receive mode is active", () => {
    const settings: AppSettings = {
      ...defaultSettings,
      voice: { ...defaultSettings.voice!, voiceMode: "both" },
    };
    render(<VoiceSettingsPanel settings={settings} onUpdate={onUpdate} />);

    expect(screen.getByLabelText("Auto-play AI responses")).toBeDefined();
  });

  it("should disable all controls when disabled prop is true", () => {
    const settings: AppSettings = {
      ...defaultSettings,
      voice: { ...defaultSettings.voice!, voiceMode: "both" },
    };
    render(
      <VoiceSettingsPanel settings={settings} onUpdate={onUpdate} disabled />,
    );

    const buttons = screen.getAllByRole("button");
    for (const button of buttons) {
      expect(button).toHaveProperty("disabled", true);
    }
  });

  it("should update TTS speed", () => {
    const settings: AppSettings = {
      ...defaultSettings,
      voice: { ...defaultSettings.voice!, voiceMode: "receive" },
    };
    render(<VoiceSettingsPanel settings={settings} onUpdate={onUpdate} />);

    const speedSlider = screen.getByLabelText(/Speed/);
    fireEvent.change(speedSlider, { target: { value: "1.5" } });

    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ ttsSpeed: 1.5 }),
    );
  });

  it("should handle missing voice settings gracefully", () => {
    const settings: AppSettings = {
      aiProvider: "google",
    };
    render(<VoiceSettingsPanel settings={settings} onUpdate={onUpdate} />);

    expect(screen.getByText("Off")).toBeDefined();
  });
});
