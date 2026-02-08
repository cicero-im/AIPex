export interface SensitiveFieldInfo {
  isSensitive: boolean;
  reason?: string;
}

const SENSITIVE_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\bssn\b/i, reason: "Social Security Number" },
  { pattern: /\bsocial\s*security\b/i, reason: "Social Security Number" },
  { pattern: /\btax\s*id\b/i, reason: "Tax Identification Number" },
  { pattern: /\bein\b/i, reason: "Employer Identification Number" },
  { pattern: /\bitin\b/i, reason: "Individual Taxpayer ID" },
  { pattern: /\bbank\s*account\b/i, reason: "Bank Account Number" },
  { pattern: /\brouting\s*number\b/i, reason: "Routing Number" },
  { pattern: /\bcredit\s*card\b/i, reason: "Credit Card Number" },
  { pattern: /\bdebit\s*card\b/i, reason: "Debit Card Number" },
  { pattern: /\bcard\s*number\b/i, reason: "Card Number" },
  { pattern: /\bcvv\b/i, reason: "Card Security Code" },
  { pattern: /\bpin\b/i, reason: "PIN" },
  { pattern: /\bpassword\b/i, reason: "Password" },
  { pattern: /\bsecret\s*(key|code|answer)\b/i, reason: "Secret" },
  {
    pattern: /\bdriver'?s?\s*licen[sc]e\b/i,
    reason: "Driver's License Number",
  },
  { pattern: /\bpassport\s*(number|no\.?|#)\b/i, reason: "Passport Number" },
  { pattern: /\bdate\s*of\s*birth\b/i, reason: "Date of Birth" },
  { pattern: /\bdob\b/i, reason: "Date of Birth" },
  { pattern: /\bmother'?s?\s*maiden\b/i, reason: "Mother's Maiden Name" },
  { pattern: /\bann?ual\s*income\b/i, reason: "Income Information" },
  { pattern: /\bmonthly\s*income\b/i, reason: "Income Information" },
  { pattern: /\bsalary\b/i, reason: "Salary Information" },
  { pattern: /\bwages?\b/i, reason: "Wage Information" },
  { pattern: /\baccount\s*number\b/i, reason: "Account Number" },
];

export function checkSensitiveField(label: string): SensitiveFieldInfo {
  for (const { pattern, reason } of SENSITIVE_PATTERNS) {
    if (pattern.test(label)) {
      return { isSensitive: true, reason };
    }
  }
  return { isSensitive: false };
}

export function filterSensitiveLabels(labels: string[]): string[] {
  return labels.filter((label) => checkSensitiveField(label).isSensitive);
}
