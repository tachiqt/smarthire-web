'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, unknown>
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

type GoogleContinueButtonProps = {
  onCredential: (credential: string) => void | Promise<void>;
  disabled?: boolean;
  /** GSI button text: continue_with | signin_with | signup_with */
  text?: 'continue_with' | 'signin_with' | 'signup_with';
};

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

export function GoogleContinueButton({
  onCredential,
  disabled,
  text = 'continue_with'
}: GoogleContinueButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptError, setScriptError] = useState(false);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-google-gsi="true"]'
    );

    const markReady = () => setScriptReady(true);

    if (existing) {
      if (window.google?.accounts?.id) markReady();
      else existing.addEventListener('load', markReady);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = 'true';
    script.onload = markReady;
    script.onerror = () => setScriptError(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!scriptReady || !GOOGLE_CLIENT_ID || !containerRef.current) return;
    if (!window.google?.accounts?.id) return;

    containerRef.current.innerHTML = '';
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        if (response?.credential) {
          void callbackRef.current(response.credential);
        }
      },
      auto_select: false,
      cancel_on_tap_outside: true
    });

    const width = Math.min(
      Math.max(containerRef.current.offsetWidth || 320, 240),
      400
    );

    window.google.accounts.id.renderButton(containerRef.current, {
      theme: 'outline',
      size: 'large',
      text,
      shape: 'rectangular',
      logo_alignment: 'left',
      width
    });
  }, [scriptReady, text]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="text-center text-xs text-muted-foreground">
        Google Sign-In is not configured (
        <code className="text-[11px]">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code>).
      </p>
    );
  }

  if (scriptError) {
    return (
      <p className="text-center text-xs text-red-600">
        Could not load Google Sign-In. Check your network and try again.
      </p>
    );
  }

  return (
    <div className="relative w-full">
      {!scriptReady && (
        <div className="flex h-12 w-full items-center justify-center rounded-xl border border-border/60 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading Google…
        </div>
      )}
      <div
        ref={containerRef}
        className={`flex w-full justify-center overflow-hidden rounded-xl ${
          disabled ? 'pointer-events-none opacity-60' : ''
        } ${!scriptReady ? 'sr-only' : ''}`}
        aria-label="Continue with Google"
      />
    </div>
  );
}
