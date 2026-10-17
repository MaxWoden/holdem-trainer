"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "./button";

// useFormStatus читает статус ближайшей родительской <form>,
// поэтому вызывать его нужно именно в дочернем компоненте, а не там, где рендерится форма.
export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  size = "md",
  className = "",
}: {
  children: React.ReactNode;
  pendingText: string;
  variant?: "primary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClass({ variant, size, className })}
    >
      {pending ? pendingText : children}
    </button>
  );
}
