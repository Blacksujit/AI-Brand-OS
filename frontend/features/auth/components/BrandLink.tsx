"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { brandHref } from "@/features/auth/headerItems";
import { useSignedInHint } from "@/features/auth/useSignedInHint";

/** The name in the header. Signed in it opens the workspace: the landing page would look like being signed out. */
export function BrandLink({ children }: { children: ReactNode }) {
  return (
    <Link href={brandHref(useSignedInHint())} className="flex min-h-[44px] items-center gap-3">
      {children}
    </Link>
  );
}
