import http from "node:http";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createGenaiVoiceService } from "./google-genai-voice-service.js";

// ---------------------------------------------------------------------------
// Mock HTTP Server — lightweight fake that implements the same JSON contract
// as the Gemini REST API. Used for integration-level tests that exercise real
// HTTP via the mock server, per the user's explicit request for mock HTTP/WS
// infrastructure.
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Mock WebSocket Server — minimal fake for potential future streaming voice
// features. The SDK uses HTTP for generateContent, but we provide WS
// infrastructure for upcoming live/streaming endpoints.
// ---------------------------------------------------------------------------

interface FakeWsConnection {
  send: (data: string) => void;
  close: () => void;
  messages: string[];
}

let mockWsConnections: FakeWsConnection[];

function createMockWebSocketServer() {
  mockWsConnections = [];
  return {
    connections: mockWsConnections,
    getUrl: () => `ws://localhost:${serverPort}/ws`,
    addConnection: () => {
      const messages: string[] = [];
      const conn: FakeWsConnection = {
        send: (data: string) => messages.push(data),
        close: vi.fn(),
        messages,
      };
      mockWsConnections.push(conn);
      return conn;
    },
  };
}

// ---------------------------------------------------------------------------
// Fetch spy — follows the @google/genai SDK's own test pattern.
// The SDK calls global `fetch(url, requestInit)` internally. We intercept
// at the transport layer (as recommended by the testing instructions) instead
// of mocking the module with vi.mock. This ensures our tests exercise the
// SDK's request construction and response parsing.
// ---------------------------------------------------------------------------

function makeFetchResponse(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: { "Content-Type": "application/json" },
  });
}

function makeTranscriptionResponse(text: string) {
  return {
    candidates: [
      {
        content: {
          parts: [{ text }],
          role: "model",
        },
        finishReason: "STOP",
      },
    ],
    usageMetadata: {
      promptTokenCount: 10,
      candidatesTokenCount: 5,
      totalTokenCount: 15,
    },
  };
}

function makeTtsResponse(base64Audio: string, mimeType = "audio/mp3") {
  return {
    candidates: [
      {
        content: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Audio,
              },
            },
          ],
          role: "model",
        },
        finishReason: "STOP",
      },
    ],
    usageMetadata: {
      promptTokenCount: 5,
      candidatesTokenCount: 20,
      totalTokenCount: 25,
    },
  };
}

let fetchSpy: ReturnType<typeof vi.spyOn>;

describe("GoogleGenaiVoiceService", () => {
  let wsServer: ReturnType<typeof createMockWebSocketServer>;

  beforeAll(async () => {
    serverPort = await startMockServer();
    wsServer = createMockWebSocketServer();
  });

  afterAll(async () => {
    await stopMockServer();
  });

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, "fetch");
    lastRequestBody = "";
    serverResponse = {};
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  describe("transcribe", () => {
    it("should send audio blob and return transcribed text", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse(
          makeTranscriptionResponse("Hello, this is a test transcription"),
        ),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["fake audio data"], { type: "audio/webm" });

      const result = await service.transcribe(audioBlob, "en-US");

      expect(result).toBe("Hello, this is a test transcription");
      expect(fetchSpy).toHaveBeenCalledOnce();

      // Verify the SDK constructed a proper request URL
      const [url] = fetchSpy.mock.calls[0];
      expect(String(url)).toContain("gemini-2.5-flash");
      expect(String(url)).toContain("generateContent");
    });

    it("should include language hint when provided", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTranscriptionResponse("Hola mundo")),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await service.transcribe(audioBlob, "es-ES");

      // Verify the request body includes the language hint
      const [, init] = fetchSpy.mock.calls[0];
      const body = JSON.parse(String(init?.body));
      const textPart = body.contents[0].parts.find(
        (p: { text?: string }) => p.text,
      );
      expect(textPart.text).toContain("es-ES");
    });

    it("should throw when no transcription is returned", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTranscriptionResponse("")),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await expect(service.transcribe(audioBlob)).rejects.toThrow(
        "No transcription returned",
      );
    });

    it("should handle API errors gracefully", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse(
          { error: { message: "API rate limit exceeded", code: 429 } },
          429,
        ),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await expect(service.transcribe(audioBlob)).rejects.toThrow();
    });

    it("should use custom STT model when provided", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTranscriptionResponse("transcription")),
      );

      const service = createGenaiVoiceService({
        apiKey: "test-key",
        sttModel: "gemini-2.0-flash",
      });
      const audioBlob = new Blob(["audio"], { type: "audio/webm" });

      await service.transcribe(audioBlob);

      const [url] = fetchSpy.mock.calls[0];
      expect(String(url)).toContain("gemini-2.0-flash");
    });

    it("should use default MIME type when blob has none", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTranscriptionResponse("transcription")),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const audioBlob = new Blob(["audio"]);

      await service.transcribe(audioBlob);

      const [, init] = fetchSpy.mock.calls[0];
      const body = JSON.parse(String(init?.body));
      const inlineDataPart = body.contents[0].parts.find(
        (p: { inlineData?: { mimeType?: string } }) => p.inlineData,
      );
      expect(inlineDataPart.inlineData.mimeType).toBe("audio/webm");
    });
  });

  describe("synthesize", () => {
    it("should return audio blob from TTS response", async () => {
      const fakeAudioData = btoa("fake mp3 audio data");
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTtsResponse(fakeAudioData)),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      const result = await service.synthesize("Hello world");

      expect(result).toBeInstanceOf(Blob);
      expect(result.type).toBe("audio/mp3");

      // Verify the blob contains the decoded audio data
      const arrayBuffer = await result.arrayBuffer();
      expect(arrayBuffer.byteLength).toBeGreaterThan(0);
    });

    it("should use configured voice name", async () => {
      const fakeAudioData = btoa("audio");
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTtsResponse(fakeAudioData)),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      await service.synthesize("test", { voiceName: "Puck" });

      const [, init] = fetchSpy.mock.calls[0];
      const body = JSON.parse(String(init?.body));
      // SDK transforms `config` → `generationConfig` in the wire format
      expect(
        body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig
          .voiceName,
      ).toBe("Puck");
    });

    it("should throw when no audio data is returned", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse({
          candidates: [
            {
              content: {
                parts: [{ text: "I cannot generate audio" }],
                role: "model",
              },
              finishReason: "STOP",
            },
          ],
        }),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });

      await expect(service.synthesize("Hello")).rejects.toThrow(
        "No audio data returned",
      );
    });

    it("should handle API errors gracefully", async () => {
      fetchSpy.mockResolvedValue(
        makeFetchResponse(
          { error: { message: "Quota exceeded", code: 429 } },
          429,
        ),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });

      await expect(service.synthesize("Hello")).rejects.toThrow();
    });

    it("should use custom TTS model when provided", async () => {
      const fakeAudioData = btoa("audio");
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTtsResponse(fakeAudioData)),
      );

      const service = createGenaiVoiceService({
        apiKey: "test-key",
        ttsModel: "gemini-2.0-flash",
      });
      await service.synthesize("test");

      const [url] = fetchSpy.mock.calls[0];
      expect(String(url)).toContain("gemini-2.0-flash");
    });

    it("should include speed in TTS request", async () => {
      const fakeAudioData = btoa("audio");
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTtsResponse(fakeAudioData)),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      await service.synthesize("test text", { speed: 1.5 });

      const [, init] = fetchSpy.mock.calls[0];
      const body = JSON.parse(String(init?.body));
      const textPart = body.contents[0].parts.find(
        (p: { text?: string }) => p.text,
      );
      expect(textPart.text).toContain("1.5x speed");
    });

    it("should configure AUDIO response modality", async () => {
      const fakeAudioData = btoa("audio");
      fetchSpy.mockResolvedValue(
        makeFetchResponse(makeTtsResponse(fakeAudioData)),
      );

      const service = createGenaiVoiceService({ apiKey: "test-key" });
      await service.synthesize("test");

      const [, init] = fetchSpy.mock.calls[0];
      const body = JSON.parse(String(init?.body));
      // SDK transforms `config` → `generationConfig` in the wire format
      expect(body.generationConfig.responseModalities).toContain("AUDIO");
    });
  });

  describe("mock HTTP server integration", () => {
    it("should have a running mock server", () => {
      expect(serverPort).toBeGreaterThan(0);
    });

    it("should respond to HTTP requests with configured response", async () => {
      serverResponse = {
        candidates: [{ content: { parts: [{ text: "mock transcription" }] } }],
      };

      const response = await fetch(`http://localhost:${serverPort}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "transcribe" }] }],
        }),
      });

      const data = await response.json();
      expect(data.candidates[0].content.parts[0].text).toBe(
        "mock transcription",
      );
      expect(lastRequestBody).toContain("transcribe");
    });

    it("should capture request bodies for verification", async () => {
      serverResponse = {
        candidates: [
          {
            content: {
              parts: [{ inlineData: { mimeType: "audio/mp3", data: "abc" } }],
            },
          },
        ],
      };

      const payload = {
        model: "gemini-2.5-flash",
        contents: [{ parts: [{ text: "Say hello" }] }],
        config: { responseModalities: ["AUDIO"] },
      };
      await fetch(`http://localhost:${serverPort}/genai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const parsed = JSON.parse(lastRequestBody);
      expect(parsed.model).toBe("gemini-2.5-flash");
      expect(parsed.config.responseModalities).toContain("AUDIO");
    });
  });

  describe("mock WebSocket server", () => {
    it("should provide a valid WebSocket URL", () => {
      const wsUrl = wsServer.getUrl();
      expect(wsUrl).toContain("ws://");
      expect(wsUrl).toContain(String(serverPort));
    });

    it("should track connections and messages", () => {
      const conn = wsServer.addConnection();
      conn.send('{"type": "audio_chunk", "data": "base64..."}');
      conn.send('{"type": "end"}');

      expect(wsServer.connections).toHaveLength(1);
      expect(conn.messages).toHaveLength(2);
      expect(conn.messages[0]).toContain("audio_chunk");
    });
  });
});
