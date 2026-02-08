import type { VoiceSessionManager } from "@aipexstudio/browser-runtime";
import { LoaderIcon, MicIcon, MicOffIcon } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";

type VoiceState = "idle" | "recording" | "transcribing";

export interface VoiceInputSlotProps {
  voiceManager: VoiceSessionManager;
  onTranscription?: (text: string) => void;
}

export const VoiceInputSlot: React.FC<VoiceInputSlotProps> = ({
  voiceManager,
  onTranscription,
}) => {
  const [state, setState] = useState<VoiceState>("idle");
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (state !== "recording") {
      setDuration(0);
      return;
    }

    const interval = setInterval(() => {
      setDuration((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [state]);

  const handleClick = useCallback(async () => {
    if (state === "recording") {
      setState("transcribing");
      try {
        const text = await voiceManager.stopRecording();
        if (text && onTranscription) {
          onTranscription(text);
        }
      } catch (error) {
        console.error("[VoiceInput] Transcription error:", error);
      } finally {
        setState("idle");
      }
    } else if (state === "idle") {
      try {
        await voiceManager.startRecording();
        setState("recording");
      } catch (error) {
        console.error("[VoiceInput] Recording error:", error);
        setState("idle");
      }
    }
  }, [state, voiceManager, onTranscription]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  if (state === "transcribing") {
    return (
      <button
        type="button"
        disabled
        className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground"
        aria-label="Transcribing speech"
      >
        <LoaderIcon className="w-4 h-4 animate-spin" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 rounded-md p-2 transition-colors ${
        state === "recording"
          ? "text-red-500 hover:text-red-600 bg-red-50 dark:bg-red-900/20"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      }`}
      aria-label={
        state === "recording"
          ? `Recording: ${formatDuration(duration)}. Click to stop.`
          : "Start voice input"
      }
    >
      {state === "recording" ? (
        <>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </span>
          <MicOffIcon className="w-4 h-4" />
          <span className="text-xs font-mono">{formatDuration(duration)}</span>
        </>
      ) : (
        <MicIcon className="w-4 h-4" />
      )}
    </button>
  );
};
