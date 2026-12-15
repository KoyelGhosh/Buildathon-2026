"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { toast } from "react-toastify";

export function DemoSignInButton({
  label,
  toastMessage,
  errorMessage
}: {
  label: string;
  toastMessage: string;
  errorMessage: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary btn-full"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        toast.info(toastMessage);
        try {
          await signIn("demo", { callbackUrl: "/patients" });
        } catch {
          toast.error(errorMessage);
          setPending(false);
        }
      }}
    >
      {label}
    </button>
  );
}
