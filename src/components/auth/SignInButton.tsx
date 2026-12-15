"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { toast } from "react-toastify";

export function SignInButton({
  label,
  signingIn,
  errorMessage,
  callbackUrl = "/patient"
}: {
  label: string;
  signingIn: string;
  errorMessage: string;
  callbackUrl?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-primary btn-full"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await signIn("google", { callbackUrl });
        } catch {
          toast.error(errorMessage);
          setPending(false);
        }
      }}
    >
      {pending ? signingIn : label}
    </button>
  );
}
