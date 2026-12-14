import { useEffect, useRef, useState } from 'react';

type Widget = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
type TurnstileWindow = Window & { turnstile?: Widget };
let loading: Promise<Widget> | undefined;
function loadWidget(): Promise<Widget> {
  const win = window as TurnstileWindow;
  if (win.turnstile) return Promise.resolve(win.turnstile);
  if (!loading) {
    loading = new Promise<Widget>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => win.turnstile ? resolve(win.turnstile) : reject(new Error('Security check unavailable.'));
      script.onerror = () => { script.remove(); reject(new Error('Security check unavailable. Reload to retry.')); };
      document.head.append(script);
    }).catch((error: unknown) => { loading = undefined; throw error; });
  }
  return loading;
}
export function TurnstileField({ siteKey, onToken, attempt }: { siteKey: string; onToken: (token: string) => void; attempt: number }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let widget: Widget | undefined;
    let id: string | undefined;
    onToken('');
    setError('');
    void loadWidget().then((api) => {
      if (!active || !container.current) return;
      widget = api;
      id = api.render(container.current, {
        sitekey: siteKey, size: 'flexible',
        callback: (token: string) => { if (active) onToken(token); },
        'expired-callback': () => { if (active) onToken(''); },
        'error-callback': () => { if (active) { onToken(''); setError('Security check failed. Reload to retry.'); } },
      });
    }).catch(() => { if (active) setError('Security check unavailable. Reload to retry.'); });
    return () => { active = false; if (widget && id) widget.remove(id); };
  }, [siteKey, onToken, attempt]);
  return <div className="min-w-0"><div ref={container} aria-label="Security check" />{error && <p role="alert" className="text-sm text-red-700">{error}</p>}</div>;
}
