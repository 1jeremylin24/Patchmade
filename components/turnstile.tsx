"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type TurnstileApi = { render: (el: HTMLElement, options: { sitekey: string }) => string; remove: (id: string) => void };
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Cloudflare's bot check. It adds a hidden "cf-turnstile-response" field to the form around it, which
 * Supabase then verifies. Shows nothing when no key is set, as in tests and local development.
 * Each answer works once, so give this a new `key` after a failed attempt.
 */
export function Turnstile() {
  const box = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!loaded || !box.current || !turnstileSiteKey || !window.turnstile) return;
    const api = window.turnstile;
    const id = api.render(box.current, { sitekey: turnstileSiteKey });
    return () => api.remove(id);
  }, [loaded]);

  if (!turnstileSiteKey) return null;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setLoaded(true)}
      />
      <div ref={box} className="mb-4 min-h-[65px]" />
    </>
  );
}
