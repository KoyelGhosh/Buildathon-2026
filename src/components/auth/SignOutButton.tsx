"use client";

import { signOut } from "next-auth/react";
import { toast } from "react-toastify";

export function SignOutButton({ label, toastMessage }: { label: string; toastMessage: string }) {
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={async () => {
        await signOut({ callbackUrl: "/login" });
        toast.info(toastMessage);
      }}
    >
      {label}
    </button>
  );
}
