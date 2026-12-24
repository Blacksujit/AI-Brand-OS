"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HEADER_COPY } from "@/features/auth/copy";
import { TAB_HREF, TAB_ITEMS } from "@/features/auth/headerItems";
import { useSignedInHint } from "@/features/auth/useSignedInHint";

/** Home, Write, Facts at the bottom of a phone. From 768px the header carries the same three links. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-10 border-t border-foreground bg-[var(--sheet)] md:hidden">
      <div className="mx-auto flex max-w-[608px]">
        {TAB_ITEMS.map((tab) => (
          <Link
            key={tab}
            href={TAB_HREF[tab]}
            aria-current={path === TAB_HREF[tab] ? "page" : undefined}
            className="flex h-14 flex-1 items-center justify-center text-base text-muted-foreground aria-[current=page]:font-extrabold aria-[current=page]:text-foreground aria-[current=page]:shadow-[inset_0_3px_0_var(--ink)]"
          >
            {HEADER_COPY[tab]}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** The same tabs under account, pricing and the other pages with a footer, for someone signed in. */
export function SignedInTabBar() {
  return useSignedInHint() === true ? <TabBar /> : null;
}
