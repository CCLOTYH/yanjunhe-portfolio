"use client";

import { useId, useState } from "react";
import { inputClasses, labelClasses } from "@/components/portfolio-admin/shared";

export function useAdminWrites() {
  const [token, setToken] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  async function adminFetch(path: string, options: RequestInit) {
    const headers = new Headers(options.headers);
    headers.set("x-admin-token", token.trim());
    const response = await fetch(path, { ...options, headers });
    if (response.status === 401) {
      setToken("");
      setAuthError("Enter a valid admin token to save or delete records.");
    } else if (response.status === 503) {
      setAuthError("Admin access is not configured on this server.");
    } else {
      setAuthError(null);
    }
    return response;
  }

  return { adminFetch, token, setToken, authError };
}

export function AdminWriteAccess({ token, setToken, authError }: {
  token: string;
  setToken: (value: string) => void;
  authError: string | null;
}) {
  const id = useId();
  return (
    <div className="mb-6 rounded-2xl border border-navy/10 bg-white p-6">
      <label htmlFor={id} className={labelClasses}>Admin token</label>
      <p id={`${id}-help`} className="mb-3 mt-2 text-sm text-zinc-600">
        Records are public. Enter your admin token to create, edit, or delete them.
        The token stays in memory and is cleared when you leave this page.
      </p>
      <input
        id={id}
        type="password"
        autoComplete="off"
        value={token}
        onChange={(event) => setToken(event.target.value)}
        aria-describedby={`${id}-help${authError ? ` ${id}-error` : ""}`}
        aria-invalid={authError ? true : undefined}
        className={inputClasses}
      />
      {authError && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-racing-red">{authError}</p>}
    </div>
  );
}
