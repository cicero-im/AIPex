import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  detectFormPurpose,
  isGovernmentSite,
} from "./form-detection-provider.js";

const mockChrome = {
  tabs: {
    onUpdated: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    query: vi.fn(),
    sendMessage: vi.fn(),
  },
};

vi.stubGlobal("chrome", mockChrome);

describe("FormDetectionProvider", () => {
  beforeEach(() => {
    mockChrome.tabs.query.mockReset();
    mockChrome.tabs.sendMessage.mockReset();
    mockChrome.tabs.onUpdated.addListener.mockClear();
    mockChrome.tabs.onUpdated.removeListener.mockClear();
    mockChrome.tabs.query.mockResolvedValue([
      { id: 1, url: "https://example.com", title: "Test Page" },
    ]);
  });

  describe("isGovernmentSite", () => {
    it("should detect .gov domains", () => {
      expect(isGovernmentSite("https://www.usa.gov/food-stamps")).toBe(true);
      expect(isGovernmentSite("https://apply.benefits.gov")).toBe(true);
    });

    it("should detect international government domains", () => {
      expect(isGovernmentSite("https://www.gov.uk/benefits")).toBe(true);
      expect(isGovernmentSite("https://www.canada.gc.ca")).toBe(true);
      expect(isGovernmentSite("https://www.australia.gov.au")).toBe(true);
    });

    it("should NOT flag non-government domains", () => {
      expect(isGovernmentSite("https://www.google.com")).toBe(false);
      expect(isGovernmentSite("https://www.govtrack.us")).toBe(false);
      expect(isGovernmentSite("https://example.com")).toBe(false);
    });

    it("should handle invalid URLs", () => {
      expect(isGovernmentSite("not-a-url")).toBe(false);
      expect(isGovernmentSite("")).toBe(false);
    });
  });

  describe("detectFormPurpose", () => {
    it("should detect food stamps / SNAP", () => {
      expect(
        detectFormPurpose("Apply for SNAP Benefits", "https://benefits.gov"),
      ).toBe("Food Assistance (SNAP)");
      expect(
        detectFormPurpose("Food Stamp Application", "https://example.gov"),
      ).toBe("Food Assistance (SNAP)");
    });

    it("should detect healthcare forms", () => {
      expect(
        detectFormPurpose("Medicaid Application", "https://medicaid.gov"),
      ).toBe("Healthcare");
      expect(
        detectFormPurpose("Health Insurance Marketplace", "https://hc.gov"),
      ).toBe("Healthcare");
    });

    it("should detect housing assistance", () => {
      expect(
        detectFormPurpose("Section 8 Application", "https://hud.gov"),
      ).toBe("Housing Assistance");
      expect(
        detectFormPurpose("Rental Assistance Program", "https://local.gov"),
      ).toBe("Housing Assistance");
    });

    it("should detect unemployment benefits", () => {
      expect(detectFormPurpose("Unemployment Claims", "https://dol.gov")).toBe(
        "Unemployment Benefits",
      );
    });

    it("should detect disability benefits", () => {
      expect(detectFormPurpose("SSI Application", "https://ssa.gov")).toBe(
        "Disability Benefits",
      );
    });

    it("should detect tax filing", () => {
      expect(detectFormPurpose("Tax Return Filing", "https://irs.gov")).toBe(
        "Tax Filing",
      );
    });

    it("should detect driver's license", () => {
      expect(
        detectFormPurpose("Driver's License Renewal", "https://dmv.gov"),
      ).toBe("Driver's License");
    });

    it("should detect voter registration", () => {
      expect(
        detectFormPurpose("Voter Registration Form", "https://vote.gov"),
      ).toBe("Voter Registration");
    });

    it("should return undefined for unrecognized forms", () => {
      expect(
        detectFormPurpose("Contact Us", "https://example.com"),
      ).toBeUndefined();
      expect(detectFormPurpose("Sign Up", "https://app.com")).toBeUndefined();
    });
  });

  describe("FormDetectionProvider class", () => {
    it("should have correct metadata", async () => {
      const { FormDetectionProvider } = await import(
        "./form-detection-provider.js"
      );
      const provider = new FormDetectionProvider();

      expect(provider.id).toBe("browser.form-detection");
      expect(provider.name).toBe("Form Detection");
      expect(provider.capabilities.canList).toBe(true);
    });

    it("should return null context when page has no forms", async () => {
      mockChrome.tabs.sendMessage.mockResolvedValue({
        hasForm: false,
        formCount: 0,
        estimatedFields: 0,
      });

      const { FormDetectionProvider } = await import(
        "./form-detection-provider.js"
      );
      const provider = new FormDetectionProvider();

      const contexts = await provider.getContexts();
      expect(contexts).toEqual([]);
    });

    it("should return form context when page has forms", async () => {
      mockChrome.tabs.query.mockResolvedValue([
        { id: 1, url: "https://benefits.gov/snap", title: "SNAP Application" },
      ]);
      mockChrome.tabs.sendMessage.mockResolvedValue({
        hasForm: true,
        formCount: 1,
        estimatedFields: 15,
      });

      const { FormDetectionProvider } = await import(
        "./form-detection-provider.js"
      );
      const provider = new FormDetectionProvider();

      const contexts = await provider.getContexts();
      expect(contexts.length).toBe(1);
      expect(contexts[0].label).toContain("Food Assistance");

      const metadata = contexts[0].metadata as Record<string, unknown>;
      expect(metadata.isGovernmentSite).toBe(true);
    });

    it("should handle sendMessage failure gracefully", async () => {
      mockChrome.tabs.sendMessage.mockRejectedValue(
        new Error("Cannot connect"),
      );

      const { FormDetectionProvider } = await import(
        "./form-detection-provider.js"
      );
      const provider = new FormDetectionProvider();

      const contexts = await provider.getContexts();
      expect(contexts).toEqual([]);
    });

    it("should set up and remove tab watchers", async () => {
      const { FormDetectionProvider } = await import(
        "./form-detection-provider.js"
      );
      const provider = new FormDetectionProvider();

      const unwatch = provider.watch(() => {});
      expect(mockChrome.tabs.onUpdated.addListener).toHaveBeenCalled();

      unwatch();
      expect(mockChrome.tabs.onUpdated.removeListener).toHaveBeenCalled();
    });
  });
});
