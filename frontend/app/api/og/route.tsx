import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { scoreBand } from "@/lib/roast/band";
import { readCardToken } from "@/lib/roast/signerFromEnv";
import { siteConfig } from "@/lib/config/site";

export const runtime = "nodejs";

const SIZE = { width: 1200, height: 630 } as const;
const INK = "#141413";
const CREAM = "#F3F0EE";

/** Share-card image. Unsigned or tampered tokens get a neutral card with no custom text. */
export function GET(request: NextRequest): ImageResponse {
  const card = readCardToken(request.nextUrl.searchParams.get("c"));
  const band = card ? scoreBand(card.s) : null;
  const accent = band?.color ?? "#F76B15";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: INK,
          color: CREAM,
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, letterSpacing: 4 }}>
          <div style={{ width: 20, height: 20, borderRadius: 10, background: accent }} />
          SLOP SCORE
        </div>

        {card && band ? (
          <div style={{ display: "flex", alignItems: "center", gap: 56 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: 280,
                height: 280,
                borderRadius: 140,
                border: `18px solid ${accent}`,
              }}
            >
              <div style={{ display: "flex", fontSize: 120, fontWeight: 800, lineHeight: 1 }}>{Math.round(card.s)}</div>
              <div style={{ display: "flex", fontSize: 26, opacity: 0.7 }}>/ 100</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 20 }}>
              <div style={{ display: "flex", fontSize: 34, color: accent, fontWeight: 700 }}>{band.title}</div>
              <div style={{ display: "flex", fontSize: 52, fontWeight: 800, lineHeight: 1.15 }}>{`“${card.h}”`}</div>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", fontSize: 80, fontWeight: 800, lineHeight: 1.05 }}>Does your post sound like AI?</div>
            <div style={{ display: "flex", fontSize: 36, opacity: 0.75 }}>Paste it. Get a score and a roast. Free.</div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, opacity: 0.8 }}>
          <div>How sloppy is yours?</div>
          <div style={{ display: "flex", color: accent, fontWeight: 700 }}>{`${siteConfig.name} · Slop Score`}</div>
        </div>
      </div>
    ),
    { ...SIZE, headers: { "cache-control": "public, max-age=86400, immutable" } },
  );
}
