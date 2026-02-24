import type { AudioPlayer as IAudioPlayer } from "./types.js";

export function createAudioPlayer(): IAudioPlayer {
  let currentAudio: HTMLAudioElement | null = null;
  let currentReject: ((reason: Error) => void) | null = null;
  let playing = false;

  return {
    async play(audioBlob: Blob): Promise<void> {
      // Stop any current playback and reject its pending promise
      if (currentAudio) {
        const pendingReject = currentReject;
        currentAudio.pause();
        URL.revokeObjectURL(currentAudio.src);
        currentAudio = null;
        currentReject = null;
        playing = false;
        pendingReject?.(new Error("Playback interrupted"));
      }

      const url = URL.createObjectURL(audioBlob);
      const audio = new Audio(url);
      currentAudio = audio;
      playing = true;

      return new Promise<void>((resolve, reject) => {
        currentReject = reject;

        audio.onended = () => {
          playing = false;
          currentReject = null;
          URL.revokeObjectURL(url);
          currentAudio = null;
          resolve();
        };

        audio.onerror = () => {
          playing = false;
          currentReject = null;
          URL.revokeObjectURL(url);
          currentAudio = null;
          reject(new Error("Audio playback failed"));
        };

        audio.play().catch((err) => {
          playing = false;
          currentReject = null;
          URL.revokeObjectURL(url);
          currentAudio = null;
          reject(err);
        });
      });
    },

    stop(): void {
      if (currentAudio) {
        const pendingReject = currentReject;
        currentAudio.pause();
        URL.revokeObjectURL(currentAudio.src);
        currentAudio = null;
        currentReject = null;
        playing = false;
        pendingReject?.(new Error("Playback stopped"));
      }
      playing = false;
    },

    isPlaying(): boolean {
      return playing;
    },
  };
}
