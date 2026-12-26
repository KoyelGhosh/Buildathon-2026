import type { AppConfig } from "@/lib/config/types";

type ValidationCopy = AppConfig["common"]["validation"];

const EXACT_KEYS: Record<string, keyof ValidationCopy> = {
  "Required.": "required",
  "Too long.": "tooLong",
  "Too short.": "tooShort",
  "Use YYYY-MM-DD.": "invalidDate",
  "Enter a real calendar date.": "realDate",
  "Invalid email.": "invalidEmail",
  "Use at least 8 characters.": "passwordLength",
  "Provide at least one field to update.": "singleField",
  "Choose an attending doctor from this hospital's directory.": "doctorChoice",
  "A hospital account with this email already exists.": "emailExists"
};

export function localizeFieldError(message: string, copy: ValidationCopy): string {
  const trimmed = message.trim();
  const exact = EXACT_KEYS[trimmed];
  if (exact) return copy[exact];
  if (/^Too small/i.test(trimmed)) return copy.tooShort;
  if (/^Too big/i.test(trimmed)) return copy.tooLong;
  if (/^Invalid email/i.test(trimmed)) return copy.invalidEmail;
  if (/^Invalid input/i.test(trimmed)) return copy.invalidInput;
  return message;
}

export function localizeFieldErrors(
  fields: Record<string, string>,
  copy: ValidationCopy
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, localizeFieldError(value, copy)])
  );
}
