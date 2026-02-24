import { LoaderIcon, Volume2Icon, VolumeXIcon } from "lucide-react";
import type React from "react";
import { useCallback, useState } from "react";

export type TtsState = "idle" | "loading" | "playing";

export interface TtsPlayButtonProps {
  text: string;
  onPlay?: (text: string) => Promise<void>;
  onStop?: () => void;
  className?: string;
}

export const TtsPlayButton: React.FC<TtsPlayButtonProps> = ({
  text,
  onPlay,
  onStop,
  className,
}) => {
  const [state, setState] = useState<TtsState>("idle");

  const handleClick = useCallback(async () => {
    if (state === "playing") {
      onStop?.();
      setState("idle");
      return;
    }

    if (!onPlay) return;

    setState("loading");
    try {
      await onPlay(text);
      setState("idle");
    } catch (err) {
      console.error("[TTS] Playback error:", err);
      setState("idle");
    }
  }, [state, text, onPlay, onStop]);

  if (!onPlay) return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-muted/50 transition-colors ${className ?? ""}`}
      aria-label={state === "playing" ? "Stop speaking" : "Read aloud"}
    >
      {state === "loading" && (
        <LoaderIcon className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
      )}
      {state === "playing" && (
        <VolumeXIcon className="w-3.5 h-3.5 text-blue-500" />
      )}
      {state === "idle" && (
        <Volume2Icon className="w-3.5 h-3.5 text-muted-foreground" />
      )}
    </button>
  );
};
