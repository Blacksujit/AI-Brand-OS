import Link from "next/link";
import { skipOptions } from "@/features/waitlist/skipTheLine";
import { WAITLIST_PAGE_COPY as copy } from "@/features/waitlist/copy";
import { LARGE_OUTLINE_BUTTON } from "@/features/redpen/styles";

/** Paying is optional. Both options link to the existing pay pages; nothing here takes money. */
export function SkipTheLine() {
  return (
    <section aria-labelledby="skip-the-line" className="mt-12 border-t border-foreground/20 pt-8">
      <h2 id="skip-the-line" className="text-lg font-bold">
        {copy.skipTitle}
      </h2>
      <p className="mt-2 max-w-[52ch] text-base text-muted-foreground">{copy.skipIntro}</p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {skipOptions().map((option) => (
          <li key={option.id} className="flex flex-col border border-foreground/30 p-4">
            <p className="font-medium">{option.title}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{option.price}</p>
            <p className="mt-2 flex-1 text-base text-muted-foreground">{option.detail}</p>
            <Link href={option.href} className={`${LARGE_OUTLINE_BUTTON} mt-4`}>
              {copy.skipButton(option.price)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
