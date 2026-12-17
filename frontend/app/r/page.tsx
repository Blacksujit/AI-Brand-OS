import type { Metadata } from "next";
import Link from "next/link";
import { scoreBand } from "@/lib/roast/band";
import { readCardToken } from "@/lib/roast/signerFromEnv";

interface SharePageProps {
  searchParams: { c?: string | string[] };
}

function tokenParam(searchParams: SharePageProps["searchParams"]): string {
  const value = Array.isArray(searchParams.c) ? searchParams.c[0] : searchParams.c;
  return value ?? "";
}

export function generateMetadata({ searchParams }: SharePageProps): Metadata {
  const token = tokenParam(searchParams);
  const card = readCardToken(token);
  const title = card ? `Specifics check ${Math.round(card.s)}/100: “${card.h}”` : "Specifics check: how generic is your post?";
  const description = "Paste any post, get a score and a roast. Free, no signup.";
  const image = `/api/og?c=${encodeURIComponent(token)}`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Landing page for shared score links: shows the card, then sends the visitor to roast their own post. */
export default function SharePage({ searchParams }: SharePageProps) {
  const card = readCardToken(tokenParam(searchParams));
  const band = card ? scoreBand(card.s) : null;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#141413] px-6 py-16 text-[#F3F0EE]">
      <div className="w-full max-w-xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#F3F0EE]/60">Someone shared their specifics check</p>
        {card && band ? (
          <>
            <div
              className="mx-auto mt-8 flex h-44 w-44 flex-col items-center justify-center rounded-full border-[14px]"
              style={{ borderColor: band.color }}
            >
              <span className="text-6xl font-extrabold leading-none">{Math.round(card.s)}</span>
              <span className="text-sm text-[#F3F0EE]/60">/ 100</span>
            </div>
            <p className="mt-6 text-lg font-semibold" style={{ color: band.color }}>
              {band.emoji} {band.title}
            </p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">“{card.h}”</h1>
          </>
        ) : (
          <h1 className="mt-8 text-4xl font-extrabold leading-tight">How generic is your post?</h1>
        )}
        <Link
          href="/#roast"
          className="mt-10 inline-flex items-center rounded-full bg-[#F76B15] px-8 py-4 text-lg font-bold text-[#141413] transition hover:scale-[1.03]"
        >
          Roast my post, free →
        </Link>
        <p className="mt-4 text-sm text-[#F3F0EE]/50">No signup. Takes 5 seconds.</p>
      </div>
    </main>
  );
}
