'use client';

import { useEffect, useRef, useState } from 'react';
import { calm } from '@/lib/motion';

export default function PinForm({ wrong }: { wrong: boolean }) {
  const [len, setLen] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setLen(input.current?.value.length ?? 0), []); // digits typed before the page was ready

  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(wrong);

  // unlock in place: the dots think, then the tiles fly apart, or the squares shake
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true);
    setBad(false);
    const res = await fetch('/api/login', { method: 'POST', headers: { accept: 'application/json' }, body: new URLSearchParams({ pin: input.current!.value }) }).catch(() => null);
    if (!res || (!res.ok && res.status !== 401)) return form.submit(); // rate limit or outage: let the browser show it
    if (res.ok) {
      sessionStorage.unlocked = '1';
      if (!calm()) { form.closest('.lock')!.classList.add('out'); await new Promise((r) => setTimeout(r, 700)); }
      return location.assign('/');
    }
    setBusy(false);
    setBad(true);
    if (!calm()) form.querySelector('.pin')!.animate({ translate: ['0', '-10px', '9px', '-6px', '4px', '0'] }, { duration: 380, easing: 'ease-out' });
    input.current!.value = '';
    setLen(0);
    input.current!.focus();
  }

  return (
    <form method="post" action="/api/login" onSubmit={send}>
      <h1>
        Agent Sandbox <span>by Dhyan</span>
      </h1>
      <p>Enter your 4-digit PIN.</p>
      {/* one real input laid over 4 squares, so typing, backspace and paste stay native */}
      <div className={busy ? 'pin busy' : 'pin'}>
        {[0, 1, 2, 3].map((i) => (
          <i key={i} aria-hidden="true" className={[i === Math.min(len, 3) && 'at', i < len && 'on'].filter(Boolean).join(' ')} />
        ))}
        <input
          ref={input} name="pin" type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required autoFocus autoComplete="off" readOnly={busy} aria-label="4-digit PIN"
          onChange={(e) => {
            const pin = e.target.value.replace(/\D/g, '');
            e.target.value = pin;
            setLen(pin.length);
            if (pin.length === 4) e.target.form?.requestSubmit();
          }}
        />
      </div>
      <button>Unlock</button>
      <p className="no" role="status">{bad ? "That PIN isn't right. Try again." : ''}</p>
    </form>
  );
}
