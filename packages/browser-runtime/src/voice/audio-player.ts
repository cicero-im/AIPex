import type { AudioPlayer as IAudioPlayer } from "./types.js";

export function createAudioPlayer(): IAudioPlayer {
  let currentAudio: HTMLAudioElement | null = null;
  let playing = false;

  return {
    async play(audioBlob: Blob): Promise<void> {
      // Stop any current playback
      if (currentAudio) {
        currentAudio.pause();
        URL.revokeObjectURL(currentAudio.src);
        currentAudio = null;
      }

      const url = URL.createObjectURL(audioBlob);
      const audio = new Audio(url);
      currentAudio = audio;
      playing = true;

      return new Promise<void>((resolve, reject) => {
        audio.onended = () => {
          playing = false;
          URL.revokeObjectURL(url);
          currentAudio = null;
          resolve();
        };

        audio.onerror = () => {
          playing = false;
          URL.revokeObjectURL(url);
          currentAudio = null;
          reject(new Error("Audio playback failed"));
        };

        audio.play().catch((err) => {
          playing = false;
          URL.revokeObjectURL(url);
          currentAudio = null;
          reject(err);
        });
      });
    },

    stop(): void {
      if (currentAudio) {
        currentAudio.pause();
        URL.revokeObjectURL(currentAudio.src);
        currentAudio = null;
      }
      playing = false;
    },

    isPlaying(): boolean {
      return playing;
    },
  };
}
