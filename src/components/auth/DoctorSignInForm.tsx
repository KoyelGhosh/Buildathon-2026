"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "react-toastify";

export function DoctorSignInForm({
  emailLabel,
  passwordLabel,
  buttonLabel,
  signingIn,
  errorMessage
}: {
  emailLabel: string;
  passwordLabel: string;
  buttonLabel: string;
  signingIn: string;
  errorMessage: string;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      toast.error(errorMessage);
      return;
    }
    setPending(true);
    try {
      const result = await signIn("doctor", {
        email: email.trim(),
        password,
        redirect: false
      });
      if (!result || result.error) {
        toast.error(errorMessage);
        setPending(false);
        return;
      }
      router.push("/patients");
      router.refresh();
    } catch {
      toast.error(errorMessage);
      setPending(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div className="form-group">
        <label className="label" htmlFor="doctor-email">
          {emailLabel}
        </label>
        <input
          className="input"
          id="doctor-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="form-group">
        <label className="label" htmlFor="doctor-password">
          {passwordLabel}
        </label>
        <input
          className="input"
          id="doctor-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      <button type="submit" className="btn btn-primary btn-full" disabled={pending}>
        {pending ? signingIn : buttonLabel}
      </button>
    </form>
  );
}
