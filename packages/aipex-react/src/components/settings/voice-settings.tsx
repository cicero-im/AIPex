import type {
  AppSettings,
  VoiceMode,
  VoiceSettings,
} from "@aipexstudio/aipex-core";
import { MicIcon, Volume2Icon, VolumeXIcon } from "lucide-react";
import type React from "react";
import { useCallback } from "react";

const VOICE_MODES: Array<{
  value: VoiceMode;
  label: string;
  description: string;
}> = [
  { value: "off", label: "Off", description: "Voice features disabled" },
  {
    value: "send",
    label: "Voice Input Only",
    description: "Speak to send messages",
  },
  {
    value: "receive",
    label: "Voice Output Only",
    description: "Hear AI responses read aloud",
  },
  {
    value: "both",
    label: "Full Voice",
    description: "Speak and hear responses",
  },
];

const TTS_VOICES = [
  { value: "Kore", label: "Kore" },
  { value: "Puck", label: "Puck" },
  { value: "Charon", label: "Charon" },
  { value: "Fenrir", label: "Fenrir" },
  { value: "Aoede", label: "Aoede" },
];

const STT_LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
  { value: "de-DE", label: "German" },
  { value: "zh-CN", label: "Chinese (Simplified)" },
  { value: "ja-JP", label: "Japanese" },
  { value: "ko-KR", label: "Korean" },
  { value: "pt-BR", label: "Portuguese (Brazil)" },
  { value: "hi-IN", label: "Hindi" },
];

export interface VoiceSettingsProps {
  settings: AppSettings;
  onUpdate: (voice: VoiceSettings) => void;
  disabled?: boolean;
}

export const VoiceSettingsPanel: React.FC<VoiceSettingsProps> = ({
  settings,
  onUpdate,
  disabled = false,
}) => {
  const voice = settings.voice ?? {
    voiceMode: "off" as VoiceMode,
    ttsVoice: "Kore",
    ttsSpeed: 1.0,
    sttLanguage: "en-US",
    autoStopSilence: 3,
    autoPlayResponses: true,
  };

  const updateVoice = useCallback(
    (updates: Partial<VoiceSettings>) => {
      onUpdate({ ...voice, ...updates });
    },
    [voice, onUpdate],
  );

  const isGoogleProvider = settings.aiProvider === "google";

  if (!isGoogleProvider) {
    return (
      <div className="p-4 rounded-lg bg-muted/50 text-sm text-muted-foreground">
        <div className="flex items-center gap-2 mb-2">
          <VolumeXIcon className="w-4 h-4" />
          <span className="font-medium">
            Voice features require Google AI provider
          </span>
        </div>
        <p>
          Switch your AI provider to Google in the main settings to enable voice
          features.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
          <MicIcon className="w-4 h-4" />
          Voice Mode
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {VOICE_MODES.map((mode) => (
            <button
              key={mode.value}
              type="button"
              disabled={disabled}
              onClick={() => updateVoice({ voiceMode: mode.value })}
              className={`p-3 rounded-lg border text-left transition-colors ${
                voice.voiceMode === mode.value
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                  : "border-border hover:bg-muted/50"
              } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
            >
              <div className="text-sm font-medium">{mode.label}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {mode.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {(voice.voiceMode === "send" || voice.voiceMode === "both") && (
        <div>
          <label
            className="text-sm font-medium block mb-2"
            htmlFor="stt-language"
          >
            Speech Language
          </label>
          <select
            id="stt-language"
            disabled={disabled}
            value={voice.sttLanguage ?? "en-US"}
            onChange={(e) => updateVoice({ sttLanguage: e.target.value })}
            className="w-full p-2 rounded-lg border bg-background text-sm"
          >
            {STT_LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {(voice.voiceMode === "receive" || voice.voiceMode === "both") && (
        <>
          <div>
            <label
              className="text-sm font-medium block mb-2 flex items-center gap-2"
              htmlFor="tts-voice"
            >
              <Volume2Icon className="w-4 h-4" />
              Voice
            </label>
            <select
              id="tts-voice"
              disabled={disabled}
              value={voice.ttsVoice ?? "Kore"}
              onChange={(e) => updateVoice({ ttsVoice: e.target.value })}
              className="w-full p-2 rounded-lg border bg-background text-sm"
            >
              {TTS_VOICES.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              className="text-sm font-medium block mb-2"
              htmlFor="tts-speed"
            >
              Speed: {voice.ttsSpeed ?? 1.0}x
            </label>
            <input
              id="tts-speed"
              type="range"
              disabled={disabled}
              min="0.5"
              max="2.0"
              step="0.1"
              value={voice.ttsSpeed ?? 1.0}
              onChange={(e) =>
                updateVoice({ ttsSpeed: Number.parseFloat(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="text-sm" htmlFor="auto-play">
              Auto-play AI responses
            </label>
            <input
              id="auto-play"
              type="checkbox"
              disabled={disabled}
              checked={voice.autoPlayResponses ?? true}
              onChange={(e) =>
                updateVoice({ autoPlayResponses: e.target.checked })
              }
              className="rounded"
            />
          </div>
        </>
      )}

      {voice.voiceMode !== "off" && (
        <div>
          <label
            className="text-sm font-medium block mb-2"
            htmlFor="silence-timeout"
          >
            Silence timeout: {voice.autoStopSilence ?? 3}s
          </label>
          <input
            id="silence-timeout"
            type="range"
            disabled={disabled}
            min="1"
            max="10"
            step="1"
            value={voice.autoStopSilence ?? 3}
            onChange={(e) =>
              updateVoice({
                autoStopSilence: Number.parseInt(e.target.value, 10),
              })
            }
            className="w-full"
          />
        </div>
      )}
    </div>
  );
};
