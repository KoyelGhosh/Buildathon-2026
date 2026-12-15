"use client";

import { toast } from "react-toastify";
import { ApiError } from "@/lib/api-client";

export type ErrorCopy = Record<string, string>;

export function errorMessage(error: unknown, errors: ErrorCopy): string {
  if (error instanceof ApiError) {
    return errors[error.code] ?? errors.UNKNOWN ?? "Something went wrong.";
  }
  return errors.UNKNOWN ?? "Something went wrong.";
}

export function notifyError(error: unknown, errors: ErrorCopy): void {
  toast.error(errorMessage(error, errors));
}
