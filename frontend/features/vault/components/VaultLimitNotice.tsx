import Link from "next/link";
import { VAULT_COPY } from "@/features/vault/copy";
import { TEXT_LINK } from "@/features/redpen/ui";
import { VAULT_LIMITS } from "@/lib/vault/vault";

interface VaultLimitNoticeProps {
  /** Facts left out by the latest save or import; render this only when it is above 0. */
  notKept: number;
  from: "save" | "import";
}

/**
 * The vault paywall (spec 001 FR-010, ADR-006): how many weren't kept, a link to Pro, and where a
 * code goes. Opened only by a save or import that went over the free limit, never on arrival.
 */
export function VaultLimitNotice({ notKept, from }: VaultLimitNoticeProps) {
  const { limit } = VAULT_COPY;
  const max = VAULT_LIMITS.freeFacts;
  return (
    <div role="alert" className="mt-3 border-l-4 border-[var(--pen-red)] pl-4">
      <p className="text-foreground">{from === "save" ? limit.notSaved(notKept, max) : limit.notImported(notKept, max)}</p>
      <Link href="/pricing" className={`${TEXT_LINK} mt-1 inline-block`}>
        {limit.link}
      </Link>
      <p className="mt-1 text-sm text-muted-foreground">{limit.codeNote}</p>
    </div>
  );
}
