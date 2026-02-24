import { describe, expect, it } from "vitest";

/**
 * Smoke test — verifies form-assistant public API imports and
 * pure functions work without any mocks.
 */
describe("form-assistant module smoke test", () => {
  it("should export all public API symbols", async () => {
    const mod = await import("./index.js");

    expect(typeof mod.getFormAssistantSkill).toBe("function");
    expect(typeof mod.groupFormFields).toBe("function");
  });

  it("should return a valid skill config", async () => {
    const { getFormAssistantSkill } = await import("./index.js");

    const skill = getFormAssistantSkill();
    expect(skill.name).toBe("Form Assistant");
    expect(skill.instructions).toBeTruthy();
    expect(skill.tools.length).toBeGreaterThan(0);
  });

  it("should group fields without error", async () => {
    const { groupFormFields } = await import("./index.js");

    const groups = groupFormFields([
      { label: "First Name", type: "text" },
      { label: "Phone Number", type: "tel" },
      { label: "Annual Income", type: "number" },
    ]);

    expect(groups.length).toBeGreaterThan(0);
    const allFields = groups.flatMap((g) => g.fields);
    expect(allFields).toHaveLength(3);
  });
});
