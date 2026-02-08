import { describe, expect, it } from "vitest";
import {
  FORM_ASSISTANT_SKILL_ID,
  type FormField,
  getFormAssistantSkill,
  groupFormFields,
} from "./index.js";

describe("FormAssistantSkill", () => {
  describe("getFormAssistantSkill", () => {
    it("should return a valid skill config", () => {
      const skill = getFormAssistantSkill();

      expect(skill.id).toBe(FORM_ASSISTANT_SKILL_ID);
      expect(skill.name).toBe("Form Assistant");
      expect(skill.description).toContain("form");
      expect(skill.instructions).toContain("form-filling assistant");
      expect(skill.tools).toContain("search_elements");
      expect(skill.tools).toContain("fill_form");
      expect(skill.tools).toContain("fill_element_by_uid");
      expect(skill.tools).toContain("click");
    });

    it("should include instructions for sensitive fields", () => {
      const skill = getFormAssistantSkill();
      expect(skill.instructions).toContain("Sensitive fields");
      expect(skill.instructions).toContain("privacy");
    });

    it("should include instructions for review before submit", () => {
      const skill = getFormAssistantSkill();
      expect(skill.instructions).toContain("Review and confirm");
      expect(skill.instructions).toContain("submit");
    });
  });

  describe("groupFormFields", () => {
    it("should group personal information fields together", () => {
      const fields: FormField[] = [
        { uid: "1", label: "First Name", type: "text", required: true },
        { uid: "2", label: "Last Name", type: "text", required: true },
        { uid: "3", label: "Date of Birth", type: "date", required: true },
        { uid: "4", label: "Email", type: "email", required: false },
      ];

      const groups = groupFormFields(fields);

      const personalGroup = groups.find(
        (g) => g.name === "Personal Information",
      );
      expect(personalGroup).toBeDefined();
      expect(personalGroup?.fields.length).toBe(3);

      const contactGroup = groups.find((g) => g.name === "Contact Information");
      expect(contactGroup).toBeDefined();
      expect(contactGroup?.fields.length).toBe(1);
    });

    it("should group address fields as contact information", () => {
      const fields: FormField[] = [
        { uid: "1", label: "Street Address", type: "text", required: true },
        { uid: "2", label: "City", type: "text", required: true },
        { uid: "3", label: "State", type: "select", required: true },
        { uid: "4", label: "Zip Code", type: "text", required: true },
      ];

      const groups = groupFormFields(fields);
      expect(groups.length).toBe(1);
      expect(groups[0].name).toBe("Contact Information");
      expect(groups[0].fields.length).toBe(4);
    });

    it("should group identity document fields", () => {
      const fields: FormField[] = [
        { uid: "1", label: "SSN", type: "text", required: true },
        {
          uid: "2",
          label: "Driver's License Number",
          type: "text",
          required: false,
        },
      ];

      const groups = groupFormFields(fields);
      const identityGroup = groups.find((g) => g.name === "Identity Documents");
      expect(identityGroup).toBeDefined();
      expect(identityGroup?.fields.length).toBe(2);
    });

    it("should group employment and income fields", () => {
      const fields: FormField[] = [
        { uid: "1", label: "Employer Name", type: "text", required: true },
        { uid: "2", label: "Job Title", type: "text", required: false },
        { uid: "3", label: "Annual Income", type: "number", required: true },
        { uid: "4", label: "Monthly Salary", type: "number", required: true },
      ];

      const groups = groupFormFields(fields);
      const employmentGroup = groups.find(
        (g) => g.name === "Employment & Income",
      );
      expect(employmentGroup).toBeDefined();
      expect(employmentGroup?.fields.length).toBe(4);
    });

    it("should group household fields together", () => {
      const fields: FormField[] = [
        { uid: "1", label: "Household Size", type: "number", required: true },
        {
          uid: "2",
          label: "Number of Dependents",
          type: "number",
          required: true,
        },
        { uid: "3", label: "Spouse Name", type: "text", required: false },
      ];

      const groups = groupFormFields(fields);
      const householdGroup = groups.find(
        (g) => g.name === "Household Information",
      );
      expect(householdGroup).toBeDefined();
      expect(householdGroup?.fields.length).toBe(3);
    });

    it("should put unrecognized fields in Other Information", () => {
      const fields: FormField[] = [
        { uid: "1", label: "Comments", type: "textarea", required: false },
        {
          uid: "2",
          label: "Preferred Contact Time",
          type: "text",
          required: false,
        },
      ];

      const groups = groupFormFields(fields);
      expect(groups.length).toBe(1);
      expect(groups[0].name).toBe("Other Information");
    });

    it("should handle empty field list", () => {
      expect(groupFormFields([])).toEqual([]);
    });

    it("should group a full SNAP application form", () => {
      const snapFields: FormField[] = [
        { uid: "1", label: "First Name", type: "text", required: true },
        { uid: "2", label: "Last Name", type: "text", required: true },
        { uid: "3", label: "Date of Birth", type: "date", required: true },
        { uid: "4", label: "Gender", type: "select", required: true },
        { uid: "5", label: "Street Address", type: "text", required: true },
        { uid: "6", label: "City", type: "text", required: true },
        { uid: "7", label: "State", type: "select", required: true },
        { uid: "8", label: "Zip Code", type: "text", required: true },
        { uid: "9", label: "Phone Number", type: "tel", required: true },
        { uid: "10", label: "SSN", type: "text", required: true },
        { uid: "11", label: "Monthly Income", type: "number", required: true },
        { uid: "12", label: "Employer Name", type: "text", required: false },
        { uid: "13", label: "Household Size", type: "number", required: true },
        {
          uid: "14",
          label: "Number of Dependents",
          type: "number",
          required: true,
        },
      ];

      const groups = groupFormFields(snapFields);

      const groupNames = groups.map((g) => g.name);
      expect(groupNames).toContain("Personal Information");
      expect(groupNames).toContain("Contact Information");
      expect(groupNames).toContain("Identity Documents");
      expect(groupNames).toContain("Employment & Income");
      expect(groupNames).toContain("Household Information");

      const totalFields = groups.reduce((sum, g) => sum + g.fields.length, 0);
      expect(totalFields).toBe(14);
    });
  });
});
