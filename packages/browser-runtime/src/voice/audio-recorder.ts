import type { AudioRecorder as IAudioRecorder } from "./types.js";

export function createAudioRecorder(): IAudioRecorder {
  let mediaRecorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let stream: MediaStream | null = null;
  let recording = false;

  return {
    async start(): Promise<void> {
      if (recording) {
        throw new Error("Already recording");
      }

      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(stream, {
        mimeType: getSupportedMimeType(),
      });
      chunks = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.start();
      recording = true;
    },

    async stop(): Promise<Blob> {
      if (!mediaRecorder || !recording) {
        throw new Error("Not recording");
      }

      return new Promise<Blob>((resolve, reject) => {
        if (!mediaRecorder) {
          reject(new Error("MediaRecorder not available"));
          return;
        }

        mediaRecorder.onstop = () => {
          const mimeType = mediaRecorder?.mimeType ?? "audio/webm";
          const blob = new Blob(chunks, { type: mimeType });
          cleanup();
          resolve(blob);
        };

        mediaRecorder.onerror = (event) => {
          cleanup();
          reject(
            new Error(
              `Recording error: ${(event as ErrorEvent).message ?? "unknown"}`,
            ),
          );
        };

        try {
          mediaRecorder.stop();
        } catch (err) {
          cleanup();
          reject(
            err instanceof Error ? err : new Error("Failed to stop recording"),
          );
        }
      });
    },

    cancel(): void {
      if (mediaRecorder && recording) {
        mediaRecorder.stop();
      }
      cleanup();
    },

    isRecording(): boolean {
      return recording;
    },
  };

  function cleanup() {
    recording = false;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      stream = null;
    }
    mediaRecorder = null;
    chunks = [];
  }
}

function getSupportedMimeType(): string {
  const types = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  for (const type of types) {
    if (
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported(type)
    ) {
      return type;
    }
  }
  return "audio/webm";
}
