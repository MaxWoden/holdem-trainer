"use client";

import { useState, type InputHTMLAttributes } from "react";

type Props = Pick<InputHTMLAttributes<HTMLInputElement>, "autoComplete" | "minLength" | "onBlur"> & {
  name: string;
  label: string;
  hint?: string;
  error?: string;
};

export function PasswordField({ name, label, hint, error, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const toggle = visible ? "Скрыть пароль" : "Показать пароль";

  return (
    <div className="grid gap-2">
      <label htmlFor={name}>{label}</label>
      <div className="relative">
        <input {...props} required id={name} name={name} type={visible ? "text" : "password"}
          className="auth-input pr-14" aria-invalid={Boolean(error)}
          aria-describedby={hint || error ? name + "-note" : undefined} />
        <button type="button" aria-label={toggle} title={toggle} aria-controls={name}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-muted hover:text-gold focus-visible:outline-gold">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div>
      {(hint || error) && <p id={name + "-note"} role={error ? "alert" : undefined}
        className={error ? "text-sm text-loss" : "text-sm text-muted"}>{error || hint}</p>}
    </div>
  );
}
