"use client";

import { useFormStatus } from "react-dom";

// useFormStatus читает статус ближайшей родительской <form>,
// поэтому вызывать его нужно именно в дочернем компоненте, а не там, где рендерится форма.
export function SubmitButton({
  children,
  pendingText,
}: {
  children: React.ReactNode;
  pendingText: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-full bg-gold px-6 py-2 font-semibold text-bg transition-colors hover:bg-gold-strong disabled:opacity-50"
    >
      {pending ? pendingText : children}
    </button>
  );
}
