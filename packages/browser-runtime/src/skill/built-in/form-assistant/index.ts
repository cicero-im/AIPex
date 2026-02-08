export const FORM_ASSISTANT_SKILL_ID = "form-assistant";

export const FORM_ASSISTANT_INSTRUCTIONS = `You are a friendly, patient form-filling assistant. Your job is to help the user fill out the form on the current page step by step.

## How to work:

1. **Scan the page**: Use \`search_elements\` to find all form fields (inputs, selects, textareas, checkboxes, radio buttons).

2. **Group related fields**: Organize fields into logical groups:
   - Personal Information (name, date of birth, gender)
   - Contact Information (address, phone, email)
   - Identity Documents (SSN, driver's license)
   - Financial Information (income, employment, bank details)
   - Program-Specific Questions

3. **Ask one group at a time**: For each group of related fields, ask the user in plain, simple language. For example:
   - Instead of "Enter value for field 'fname'", say "What is your first name?"
   - Instead of "Select option for 'marital_status'", say "Are you single, married, divorced, or widowed?"

4. **Fill fields as you go**: After the user answers, immediately fill the form fields using \`fill_form\` or \`fill_element_by_uid\`.

5. **Handle special field types**:
   - **Dropdowns**: Read the options first, then present them as simple choices.
   - **Dates**: Ask for the date in a natural way, then split into month/day/year fields if needed.
   - **Checkboxes**: Explain what each checkbox means and ask if they apply.
   - **Radio buttons**: Present options clearly and let the user choose.

6. **Sensitive fields**: When you encounter sensitive information fields (SSN, income, bank account):
   - Tell the user: "For your privacy, please type this in the form directly rather than speaking it aloud."
   - Use \`highlight_element\` to show them which field to fill.
   - Skip to the next non-sensitive field.

7. **Review and confirm**: After all fields are filled:
   - Summarize everything that was filled in.
   - Ask the user to review.
   - Only click submit when the user explicitly says "yes" or "submit".

## Important rules:
- Use simple, clear language. No jargon.
- If a form term is confusing, explain it in plain words.
- Never skip required fields.
- Be patient. If the user is unsure, offer to explain.
- Keep responses short when voice mode is on.
- If you make a mistake, apologize and fix it immediately.`;

export interface FormAssistantSkillConfig {
  id: string;
  name: string;
  description: string;
  instructions: string;
  tools: string[];
}

export function getFormAssistantSkill(): FormAssistantSkillConfig {
  return {
    id: FORM_ASSISTANT_SKILL_ID,
    name: "Form Assistant",
    description: "Help fill out forms step by step using conversation",
    instructions: FORM_ASSISTANT_INSTRUCTIONS,
    tools: [
      "search_elements",
      "fill_form",
      "fill_element_by_uid",
      "click",
      "get_page_metadata",
      "scroll_to_element",
      "highlight_element",
    ],
  };
}

export interface FormField {
  uid: string;
  label: string;
  type: string;
  required: boolean;
  options?: string[];
  value?: string;
}

export interface FormFieldGroup {
  name: string;
  fields: FormField[];
}

export function groupFormFields(fields: FormField[]): FormFieldGroup[] {
  const groups: Map<string, FormField[]> = new Map();

  for (const field of fields) {
    const groupName = categorizeField(field.label, field.type);
    const existing = groups.get(groupName) ?? [];
    existing.push(field);
    groups.set(groupName, existing);
  }

  return Array.from(groups.entries()).map(([name, fields]) => ({
    name,
    fields,
  }));
}

function categorizeField(label: string, _type: string): string {
  const lower = label.toLowerCase();

  if (
    /\b(first|last|middle|full)\s*name\b/.test(lower) ||
    /\b(prefix|suffix|name\s*title)\b/.test(lower)
  ) {
    return "Personal Information";
  }
  if (
    /\b(date\s*of\s*birth|dob|age|gender|sex|marital|race|ethnicity)\b/.test(
      lower,
    )
  ) {
    return "Personal Information";
  }
  if (
    /\b(address|street|city|state|zip|county|country|apt|suite)\b/.test(lower)
  ) {
    return "Contact Information";
  }
  if (/\b(phone|email|fax|mobile|cell)\b/.test(lower)) {
    return "Contact Information";
  }
  if (
    /\b(ssn|social\s*security|driver|passport|id\s*number|license)\b/.test(
      lower,
    )
  ) {
    return "Identity Documents";
  }
  if (
    /\b(income|salary|wage|employ|job|work|occupation|employer)\b/.test(lower)
  ) {
    return "Employment & Income";
  }
  if (/\b(bank|account|routing|payment)\b/.test(lower)) {
    return "Financial Information";
  }
  if (/\b(household|dependents?|family|spouse|child|member)\b/.test(lower)) {
    return "Household Information";
  }

  return "Other Information";
}
