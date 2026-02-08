import { describe, expect, it } from "vitest";
import {
  checkSensitiveField,
  filterSensitiveLabels,
} from "./sensitive-field-guard.js";

describe("SensitiveFieldGuard", () => {
  describe("checkSensitiveField", () => {
    it("should detect SSN fields", () => {
      expect(checkSensitiveField("SSN").isSensitive).toBe(true);
      expect(checkSensitiveField("ssn").isSensitive).toBe(true);
      expect(checkSensitiveField("Enter your SSN").isSensitive).toBe(true);
      expect(checkSensitiveField("Social Security Number").isSensitive).toBe(
        true,
      );
      expect(checkSensitiveField("social security").isSensitive).toBe(true);
      expect(checkSensitiveField("SocialSecurity").isSensitive).toBe(true);
    });

    it("should detect bank account fields", () => {
      expect(checkSensitiveField("Bank Account Number").isSensitive).toBe(true);
      expect(checkSensitiveField("bank account").isSensitive).toBe(true);
      expect(checkSensitiveField("Routing Number").isSensitive).toBe(true);
      expect(checkSensitiveField("routing number").isSensitive).toBe(true);
    });

    it("should detect credit card fields", () => {
      expect(checkSensitiveField("Credit Card Number").isSensitive).toBe(true);
      expect(checkSensitiveField("Debit Card").isSensitive).toBe(true);
      expect(checkSensitiveField("Card Number").isSensitive).toBe(true);
      expect(checkSensitiveField("CVV").isSensitive).toBe(true);
    });

    it("should detect income fields", () => {
      expect(checkSensitiveField("Annual Income").isSensitive).toBe(true);
      expect(checkSensitiveField("Monthly Income").isSensitive).toBe(true);
      expect(checkSensitiveField("Salary").isSensitive).toBe(true);
      expect(checkSensitiveField("Wages").isSensitive).toBe(true);
    });

    it("should detect identity document fields", () => {
      expect(checkSensitiveField("Driver's License").isSensitive).toBe(true);
      expect(checkSensitiveField("Drivers License").isSensitive).toBe(true);
      expect(checkSensitiveField("Passport Number").isSensitive).toBe(true);
      expect(checkSensitiveField("passport no.").isSensitive).toBe(true);
    });

    it("should detect password and PIN fields", () => {
      expect(checkSensitiveField("Password").isSensitive).toBe(true);
      expect(checkSensitiveField("Enter your PIN").isSensitive).toBe(true);
    });

    it("should detect personal information fields", () => {
      expect(checkSensitiveField("Date of Birth").isSensitive).toBe(true);
      expect(checkSensitiveField("DOB").isSensitive).toBe(true);
      expect(checkSensitiveField("Mother's Maiden Name").isSensitive).toBe(
        true,
      );
    });

    it("should detect tax ID fields", () => {
      expect(checkSensitiveField("Tax ID").isSensitive).toBe(true);
      expect(checkSensitiveField("EIN").isSensitive).toBe(true);
      expect(checkSensitiveField("ITIN").isSensitive).toBe(true);
    });

    it("should NOT flag non-sensitive fields", () => {
      expect(checkSensitiveField("First Name").isSensitive).toBe(false);
      expect(checkSensitiveField("Last Name").isSensitive).toBe(false);
      expect(checkSensitiveField("Email Address").isSensitive).toBe(false);
      expect(checkSensitiveField("Phone Number").isSensitive).toBe(false);
      expect(checkSensitiveField("Street Address").isSensitive).toBe(false);
      expect(checkSensitiveField("City").isSensitive).toBe(false);
      expect(checkSensitiveField("State").isSensitive).toBe(false);
      expect(checkSensitiveField("Zip Code").isSensitive).toBe(false);
      expect(checkSensitiveField("Country").isSensitive).toBe(false);
    });

    it("should NOT flag fields that contain social but not social security", () => {
      expect(checkSensitiveField("Social Media").isSensitive).toBe(false);
      expect(checkSensitiveField("Social Worker Name").isSensitive).toBe(false);
    });

    it("should return the reason for sensitivity", () => {
      const ssnResult = checkSensitiveField("SSN");
      expect(ssnResult.reason).toBe("Social Security Number");

      const bankResult = checkSensitiveField("Bank Account");
      expect(bankResult.reason).toBe("Bank Account Number");

      const incomeResult = checkSensitiveField("Annual Income");
      expect(incomeResult.reason).toBe("Income Information");
    });

    it("should be case insensitive", () => {
      expect(checkSensitiveField("SOCIAL SECURITY NUMBER").isSensitive).toBe(
        true,
      );
      expect(checkSensitiveField("Social Security Number").isSensitive).toBe(
        true,
      );
      expect(checkSensitiveField("social security number").isSensitive).toBe(
        true,
      );
    });
  });

  describe("filterSensitiveLabels", () => {
    it("should return only sensitive labels from a list", () => {
      const labels = [
        "First Name",
        "SSN",
        "Email",
        "Bank Account Number",
        "City",
        "Annual Income",
      ];

      const sensitive = filterSensitiveLabels(labels);

      expect(sensitive).toEqual([
        "SSN",
        "Bank Account Number",
        "Annual Income",
      ]);
    });

    it("should return empty array when no sensitive fields exist", () => {
      const labels = ["First Name", "Last Name", "Email", "Phone"];
      expect(filterSensitiveLabels(labels)).toEqual([]);
    });

    it("should handle empty input", () => {
      expect(filterSensitiveLabels([])).toEqual([]);
    });
  });
});
