import { LoaderIcon, MicIcon, MicOffIcon } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "../../ui/button.js";

export type VoiceInputState = "idle" | "recording" | "transcribing";

export interface VoiceInputButtonProps {
  onStartRecording?: () => void;
  onStopRecording?: () => void;
  state?: VoiceInputState;
  disabled?: boolean;
  className?: string;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  onStartRecording,
  onStopRecording,
  state = "idle",
  disabled = false,
  className,
}) => {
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

  const handleClick = useCallback(() => {
    if (state === "recording") {
      onStopRecording?.();
    } else if (state === "idle") {
      onStartRecording?.();
    }
  }, [state, onStartRecording, onStopRecording]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  if (state === "transcribing") {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled
        className={className}
        aria-label="Transcribing speech"
      >
        <LoaderIcon className="w-4 h-4 animate-spin" />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={disabled}
      onClick={handleClick}
      className={`${className ?? ""} ${state === "recording" ? "text-red-500 hover:text-red-600" : ""}`}
      aria-label={
        state === "recording"
          ? `Recording: ${formatDuration(duration)}. Click to stop.`
          : "Start voice input"
      }
    >
      {state === "recording" ? (
        <span className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </span>
          <MicOffIcon className="w-4 h-4" />
          <span className="text-xs">{formatDuration(duration)}</span>
        </span>
      ) : (
        <MicIcon className="w-4 h-4" />
      )}
    </Button>
  );
};
