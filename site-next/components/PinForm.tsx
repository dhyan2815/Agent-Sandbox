'use client';

export default function PinForm({ wrong }: { wrong: boolean }) {
  return (
    <form method="post" action="/api/login">
      <h1>
        Agent Sandbox <span>by Dhyan</span>
      </h1>
      <p>Enter your 4-digit PIN.</p>
      <input
        name="pin" type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required autoFocus autoComplete="off" aria-label="4-digit PIN"
        onChange={(e) => e.target.value.length === 4 && e.target.form?.requestSubmit()}
      />
      <button>Unlock</button>
      <p className="no" role="status">{wrong ? "That PIN isn't right. Try again." : ''}</p>
    </form>
  );
}
