"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { toast } from "react-toastify";

export function SignInButton({
  label,
  signingIn,
  errorMessage
}: {
  label: string;
  signingIn: string;
  errorMessage: string;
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
          await signIn("google", { callbackUrl: "/patients" });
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
