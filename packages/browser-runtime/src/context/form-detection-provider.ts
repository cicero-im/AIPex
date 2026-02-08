import type {
  Context,
  ContextProvider,
  ContextQuery,
} from "@aipexstudio/aipex-core";

export interface FormDetectionContext {
  hasForm: boolean;
  formCount: number;
  estimatedFields: number;
  formPurpose?: string;
  isGovernmentSite?: boolean;
}

const GOV_DOMAINS = [".gov", ".gov.uk", ".gc.ca", ".gov.au", ".govt.nz"];

const FORM_PURPOSE_PATTERNS: Array<{ pattern: RegExp; purpose: string }> = [
  { pattern: /snap|food\s*stamp|ebt/i, purpose: "Food Assistance (SNAP)" },
  { pattern: /medicaid|medicare|health\s*insurance/i, purpose: "Healthcare" },
  { pattern: /tanf|cash\s*assistance|welfare/i, purpose: "Cash Assistance" },
  {
    pattern: /housing|section\s*8|rental\s*assist/i,
    purpose: "Housing Assistance",
  },
  { pattern: /unemployment|jobless/i, purpose: "Unemployment Benefits" },
  { pattern: /disability|ssi|ssdi/i, purpose: "Disability Benefits" },
  { pattern: /wic|women.*infant/i, purpose: "WIC Program" },
  { pattern: /tax\s*(return|filing|form)/i, purpose: "Tax Filing" },
  { pattern: /driver'?s?\s*licen[sc]e|dmv/i, purpose: "Driver's License" },
  { pattern: /voter\s*registration/i, purpose: "Voter Registration" },
  { pattern: /passport\s*application/i, purpose: "Passport Application" },
  { pattern: /birth\s*certificate/i, purpose: "Birth Certificate" },
];

export function detectFormPurpose(
  title: string,
  url: string,
): string | undefined {
  const text = `${title} ${url}`;
  for (const { pattern, purpose } of FORM_PURPOSE_PATTERNS) {
    if (pattern.test(text)) {
      return purpose;
    }
  }
  return undefined;
}

export function isGovernmentSite(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return GOV_DOMAINS.some((domain) => hostname.endsWith(domain));
  } catch {
    return false;
  }
}

export class FormDetectionProvider implements ContextProvider {
  id = "browser.form-detection";
  name = "Form Detection";
  description = "Detects forms on the current page and provides metadata";

  capabilities = {
    canList: true,
    canSearch: false,
    canWatch: true,
    types: ["custom" as const],
  };

  async getContexts(_query?: ContextQuery): Promise<Context[]> {
    const context = await this.detectForms();
    return context ? [context] : [];
  }

  async getContext(id: string): Promise<Context | null> {
    if (!id.startsWith("form-")) return null;
    return this.detectForms();
  }

  watch(callback: (contexts: Context[]) => void): () => void {
    const handleChange = () => {
      void this.getContexts().then(callback);
    };

    chrome.tabs.onUpdated.addListener(handleChange);
    return () => {
      chrome.tabs.onUpdated.removeListener(handleChange);
    };
  }

  private async detectForms(): Promise<Context | null> {
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab?.id || !tab.url) return null;

      let formInfo: FormDetectionContext;
      try {
        const result = await chrome.tabs.sendMessage(tab.id, {
          action: "detectForms",
        });
        formInfo = result as FormDetectionContext;
      } catch {
        formInfo = {
          hasForm: false,
          formCount: 0,
          estimatedFields: 0,
        };
      }

      const govSite = isGovernmentSite(tab.url);
      const purpose = detectFormPurpose(tab.title ?? "", tab.url);

      const detection: FormDetectionContext = {
        ...formInfo,
        isGovernmentSite: govSite,
        formPurpose: purpose ?? formInfo.formPurpose,
      };

      if (!detection.hasForm) return null;

      const label = detection.formPurpose
        ? `Form: ${detection.formPurpose}`
        : `Form on page (${detection.formCount} form${detection.formCount > 1 ? "s" : ""})`;

      return {
        id: `form-${tab.id}`,
        type: "custom",
        providerId: this.id,
        label,
        value: JSON.stringify(detection),
        metadata: {
          tabId: tab.id,
          url: tab.url,
          ...detection,
        },
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error("Failed to detect forms:", error);
      return null;
    }
  }
}
