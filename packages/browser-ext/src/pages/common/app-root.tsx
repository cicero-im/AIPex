/**
 * Browser Extension App Root
 * Simple wrapper using browser-specific hooks
 */

import { useAgent, useChatConfig } from "@aipexstudio/aipex-react";
import ChatBot from "@aipexstudio/aipex-react/components/chatbot";
import type { InterventionMode } from "@aipexstudio/aipex-react/components/intervention";
import { I18nProvider } from "@aipexstudio/aipex-react/i18n/context";
import type { Language } from "@aipexstudio/aipex-react/i18n/types";
import { ThemeProvider } from "@aipexstudio/aipex-react/theme/context";
import type { Theme } from "@aipexstudio/aipex-react/theme/types";
import {
  ChromeStorageAdapter,
  createAudioPlayer,
  createAudioRecorder,
  createGenaiVoiceService,
  createVoiceSessionManager,
} from "@aipexstudio/browser-runtime";
import React, { useCallback, useMemo, useState } from "react";
import ReactDOM from "react-dom/client";
import { chromeStorageAdapter } from "../../hooks";
import { AutomationModeInputToolbar } from "../../lib/automation-mode-toolbar";
import {
  BROWSER_AGENT_CONFIG,
  useBrowserContextProviders,
  useBrowserModelFactory,
  useBrowserStorage,
  useBrowserTools,
} from "../../lib/browser-agent-config";
import { BrowserChatHeader } from "../../lib/browser-chat-header";
import { InterventionModeProvider } from "../../lib/intervention-mode-context";
import { InterventionUI } from "../../lib/intervention-ui";
import { VoiceInputSlot } from "../../lib/voice-input-slot";

const i18nStorageAdapter = new ChromeStorageAdapter<Language>();
const themeStorageAdapter = new ChromeStorageAdapter<Theme>();

function useVoiceManager(
  apiKey: string | undefined,
  voiceSettings?: {
    sttLanguage?: string;
    ttsVoice?: string;
    ttsSpeed?: number;
  },
) {
  return useMemo(() => {
    if (!apiKey) return null;
    const recorder = createAudioRecorder();
    const player = createAudioPlayer();
    const voiceService = createGenaiVoiceService({ apiKey });
    return createVoiceSessionManager({
      recorder,
      player,
      voiceService,
      sttLanguage: voiceSettings?.sttLanguage,
      ttsConfig: voiceSettings?.ttsVoice
        ? {
            voiceName: voiceSettings.ttsVoice,
            speed: voiceSettings.ttsSpeed,
          }
        : undefined,
    });
  }, [
    apiKey,
    voiceSettings?.sttLanguage,
    voiceSettings?.ttsVoice,
    voiceSettings?.ttsSpeed,
  ]);
}

function ChatApp() {
  const { settings, isLoading } = useChatConfig({
    storageAdapter: chromeStorageAdapter,
    autoLoad: true,
  });

  const storage = useBrowserStorage();
  const modelFactory = useBrowserModelFactory();
  const contextProviders = useBrowserContextProviders();
  const tools = useBrowserTools();

  const { agent, error } = useAgent({
    settings,
    isLoading,
    modelFactory,
    storage,
    contextProviders,
    tools,
    ...BROWSER_AGENT_CONFIG,
  });

  const [interventionMode, setInterventionMode] =
    useState<InterventionMode>("passive");

  const googleApiKey =
    settings.aiProvider === "google" ? settings.aiToken : undefined;
  const voiceManager = useVoiceManager(googleApiKey, settings.voice);

  const voiceMode = settings.voice?.voiceMode ?? "off";
  const showVoiceInput = voiceMode === "send" || voiceMode === "both";

  const renderVoiceInput = useCallback(
    (props: { onTranscription?: (text: string) => void }) => {
      if (!showVoiceInput || !voiceManager) return null;
      return (
        <VoiceInputSlot
          voiceManager={voiceManager}
          onTranscription={props.onTranscription}
        />
      );
    },
    [showVoiceInput, voiceManager],
  );

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <InterventionModeProvider
      mode={interventionMode}
      setMode={setInterventionMode}
    >
      <ChatBot
        agent={agent}
        configError={error}
        initialSettings={settings}
        storageAdapter={chromeStorageAdapter}
        components={{
          Header: BrowserChatHeader,
        }}
        slots={{
          afterMessages: () => (
            <InterventionUI
              mode={interventionMode}
              onModeChange={setInterventionMode}
            />
          ),
          inputToolbar: (props) => <AutomationModeInputToolbar {...props} />,
          voiceInput: showVoiceInput ? renderVoiceInput : undefined,
        }}
      />
    </InterventionModeProvider>
  );
}

export function renderChatApp() {
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    return;
  }

  const App = () => (
    <I18nProvider storageAdapter={i18nStorageAdapter}>
      <ThemeProvider storageAdapter={themeStorageAdapter}>
        <ChatApp />
      </ThemeProvider>
    </I18nProvider>
  );

  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
