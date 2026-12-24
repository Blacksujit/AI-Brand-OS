import type { KeyboardEvent } from "react";
import { VAULT_LIMITS } from "@/lib/vault/vault";

interface FactFieldProps {
  id: string;
  label: string;
  value: string;
  onChange(text: string): void;
  placeholder?: string;
  /** What is wrong with the text, said under the field. */
  problem: string | null;
  autoFocus?: boolean;
  /** Written on lines, on a desk where the field is always open. */
  ruled?: boolean;
  onEscape?(): void;
}

/** One fact as text: the same field for a new one and for an edit. */
export function FactField({ id, label, value, onChange, placeholder, problem, autoFocus, ruled = false, onEscape }: FactFieldProps) {
  const problemId = `${id}-problem`;
  return (
    <>
      <label htmlFor={id} className={`mb-2 block leading-6 ${ruled ? "text-lg font-extrabold text-foreground" : "text-base text-muted-foreground"}`}>
        {label}
      </label>
      <textarea
        id={id}
        autoFocus={autoFocus}
        rows={ruled ? 2 : 3}
        maxLength={VAULT_LIMITS.textMax}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key === "Escape") onEscape?.();
        }}
        aria-invalid={problem !== null}
        aria-describedby={problem ? problemId : undefined}
        className={`block w-full text-lg text-foreground placeholder:text-muted-foreground ${ruled ? "ruled-sheet ruled-inset resize-none bg-transparent p-0 leading-8" : "resize-y border border-foreground bg-background px-3 py-2 leading-6"}`}
      />
      {problem && (
        <p id={problemId} role="alert" className="mt-2 text-base font-bold leading-6 text-foreground">
          {problem}
        </p>
      )}
    </>
  );
}
