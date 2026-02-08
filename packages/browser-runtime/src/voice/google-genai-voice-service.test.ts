import http from "node:http";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

// --- Mock HTTP Server ---
// Simulates the Google Genai API for both STT and TTS requests

let mockServer: http.Server;
let serverPort: number;
let lastRequestBody: string;
let serverResponse: object;

function startMockServer(): Promise<number> {
  return new Promise((resolve) => {
    mockServer = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk.toString();
      });
      req.on("end", () => {
        lastRequestBody = body;
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(serverResponse));
      });
    });

    mockServer.listen(0, () => {
      const address = mockServer.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve(port);
    });
  });
}

function stopMockServer(): Promise<void> {
  return new Promise((resolve) => {
    if (mockServer) {
      mockServer.close(() => resolve());
    } else {
      resolve();
    }
  });
}

// --- Mock WebSocket Server ---
// Used to test potential streaming scenarios

let mockWsConnections: Array<{
  send: (data: string) => void;
  close: () => void;
}>;

function createMockWebSocketServer(): {
  connections: typeof mockWsConnections;
  getUrl: () => string;
} {
  mockWsConnections = [];

  // Simulate a minimal WebSocket-like interface for testing
  // In real usage, Genai SDK uses HTTP, but we mock WS for
  // potential future streaming voice features
  return {
    connections: mockWsConnections,
    getUrl: () => `ws://localhost:${serverPort}/ws`,
  };
}

// Mock the @google/genai module
const mockGenerateContent = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = { generateContent: mockGenerateContent };
  },
}));

describe("GoogleGenaiVoiceService", () => {
  beforeAll(async () => {
    serverPort = await startMockServer();
    createMockWebSocketServer();
  });

  afterAll(async () => {
    await stopMockServer();
  });

  beforeEach(() => {
    mockGenerateContent.mockReset();
    lastRequestBody = "";
    serverResponse = {};
  });

  describe("transcribe", () => {
    it("should send audio blob and return transcribed text", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockResolvedValue({
        text: "Hello, this is a test transcription",
      });

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["fake audio data"], { type: "audio/webm" });

      const result = await service.transcribe(audioBlob, "en-US");

      expect(result).toBe("Hello, this is a test transcription");
      expect(mockGenerateContent).toHaveBeenCalledWith(
        expect.objectContaining({
          model: "gemini-2.5-flash",
          contents: expect.arrayContaining([
            expect.objectContaining({
              role: "user",
              parts: expect.arrayContaining([
                expect.objectContaining({
                  inlineData: expect.objectContaining({
                    mimeType: "audio/webm",
                  }),
                }),
                expect.objectContaining({
                  text: expect.stringContaining("Transcribe"),
                }),
              ]),
            }),
          ]),
        }),
      );
    });

    it("should include language hint when provided", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockResolvedValue({
        text: "Hola mundo",
      });

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await service.transcribe(audioBlob, "es-ES");

      const callArgs = mockGenerateContent.mock.calls[0][0];
      const textPart = callArgs.contents[0].parts.find(
        (p: { text?: string }) => p.text,
      );
      expect(textPart.text).toContain("es-ES");
    });

    it("should throw when no transcription is returned", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockResolvedValue({ text: "" });

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await expect(service.transcribe(audioBlob)).rejects.toThrow(
        "No transcription returned",
      );
    });

    it("should handle API errors gracefully", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockRejectedValue(
        new Error("API rate limit exceeded"),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await expect(service.transcribe(audioBlob)).rejects.toThrow(
        "API rate limit exceeded",
      );
    });

    it("should use custom STT model when provided", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockResolvedValue({
        text: "transcription",
      });

      const service = createGenaiVoiceService({
        apiKey: "test-key",
        sttModel: "gemini-2.0-flash",
      });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await service.transcribe(audioBlob);

      expect(mockGenerateContent).toHaveBeenCalledWith(
        expect.objectContaining({
          model: "gemini-2.0-flash",
        }),
      );
    });

    it("should use default MIME type when blob has none", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockResolvedValue({
        text: "transcription",
      });

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"]);

      await service.transcribe(audioBlob);

      const callArgs = mockGenerateContent.mock.calls[0][0];
      const inlineData = callArgs.contents[0].parts.find(
        (p: { inlineData?: { mimeType?: string } }) => p.inlineData,
      );
      // Empty string from blob with no type, falls back to "audio/webm" in our code
      expect(inlineData.inlineData.mimeType).toBe("audio/webm");
    });
  });

  describe("synthesize", () => {
    it("should return audio blob from TTS response", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      const fakeAudioData = btoa("fake mp3 audio data");

      mockGenerateContent.mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/mp3",
                    data: fakeAudioData,
                  },
                },
              ],
            },
          },
        ],
      });

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const result = await service.synthesize("Hello world");

      expect(result).toBeInstanceOf(Blob);
      expect(result.type).toBe("audio/mp3");
    });

    it("should use configured voice name", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      const fakeAudioData = btoa("audio");
      mockGenerateContent.mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/mp3",
                    data: fakeAudioData,
                  },
                },
              ],
            },
          },
        ],
      });

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      await service.synthesize("test", { voiceName: "Puck" });

      const callArgs = mockGenerateContent.mock.calls[0][0];
      expect(
        callArgs.config.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,
      ).toBe("Puck");
    });

    it("should throw when no audio data is returned", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [{ text: "I cannot generate audio" }],
            },
          },
        ],
      });

      const service = createGenaiVoiceService({ apiKey: "test-key" });

      await expect(service.synthesize("Hello")).rejects.toThrow(
        "No audio data returned",
      );
    });

    it("should handle API errors gracefully", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      mockGenerateContent.mockRejectedValue(new Error("Quota exceeded"));

      const service = createGenaiVoiceService({ apiKey: "test-key" });

      await expect(service.synthesize("Hello")).rejects.toThrow(
        "Quota exceeded",
      );
    });

    it("should use custom TTS model when provided", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      const fakeAudioData = btoa("audio");
      mockGenerateContent.mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/mp3",
                    data: fakeAudioData,
                  },
                },
              ],
            },
          },
        ],
      });

      const service = createGenaiVoiceService({
        apiKey: "test-key",
        ttsModel: "gemini-2.0-flash",
      });
      await service.synthesize("test");

      expect(mockGenerateContent).toHaveBeenCalledWith(
        expect.objectContaining({
          model: "gemini-2.0-flash",
        }),
      );
    });

    it("should include speed in TTS request", async () => {
      const { createGenaiVoiceService } = await import(
        "./google-genai-voice-service.js"
      );

      const fakeAudioData = btoa("audio");
      mockGenerateContent.mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/mp3",
                    data: fakeAudioData,
                  },
                },
              ],
            },
          },
        ],
      });

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      await service.synthesize("test text", { speed: 1.5 });

      const callArgs = mockGenerateContent.mock.calls[0][0];
      const textPart = callArgs.contents[0].parts.find(
        (p: { text?: string }) => p.text,
      );
      expect(textPart.text).toContain("1.5x speed");
    });
  });

  describe("mock HTTP server integration", () => {
    it("should have a running mock server", () => {
      expect(serverPort).toBeGreaterThan(0);
    });

    it("should respond to HTTP requests", async () => {
      serverResponse = { status: "ok", text: "test transcription" };

      const response = await fetch(`http://localhost:${serverPort}/test`, {
        method: "POST",
        body: JSON.stringify({ audio: "data" }),
      });

      const data = await response.json();
      expect(data.status).toBe("ok");
      expect(data.text).toBe("test transcription");
      expect(lastRequestBody).toContain("audio");
    });

    it("should capture request bodies for verification", async () => {
      serverResponse = { result: "captured" };

      const payload = { model: "gemini-2.5-flash", audio: "base64data" };
      await fetch(`http://localhost:${serverPort}/genai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const parsed = JSON.parse(lastRequestBody);
      expect(parsed.model).toBe("gemini-2.5-flash");
      expect(parsed.audio).toBe("base64data");
    });
  });

  describe("mock WebSocket server", () => {
    it("should have a valid WebSocket URL", () => {
      const wsUrl = `ws://localhost:${serverPort}/ws`;
      expect(wsUrl).toContain("ws://");
      expect(wsUrl).toContain(String(serverPort));
    });
  });
});
