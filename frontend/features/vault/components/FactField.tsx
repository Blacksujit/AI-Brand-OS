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
  onEscape?(): void;
}

/** One fact as text: the same field for a new one and for an edit. */
export function FactField({ id, label, value, onChange, placeholder, problem, autoFocus, onEscape }: FactFieldProps) {
  const problemId = `${id}-problem`;
  return (
    <>
      <label htmlFor={id} className="mb-2 block text-base leading-6 text-muted-foreground">
        {label}
      </label>
      <textarea
        id={id}
        autoFocus={autoFocus}
        rows={3}
        maxLength={VAULT_LIMITS.textMax}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key === "Escape") onEscape?.();
        }}
        aria-invalid={problem !== null}
        aria-describedby={problem ? problemId : undefined}
        className="block w-full resize-y border border-foreground bg-background px-3 py-2 text-lg leading-6 text-foreground placeholder:text-muted-foreground"
      />
      {problem && (
        <p id={problemId} role="alert" className="mt-2 text-base font-bold leading-6 text-foreground">
          {problem}
        </p>
      )}
    </>
  );
}
