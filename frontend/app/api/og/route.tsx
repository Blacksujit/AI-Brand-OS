import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { scoreBand } from "@/lib/roast/band";
import { readCardToken } from "@/lib/roast/signerFromEnv";
import { isFixCard } from "@/lib/roast/card";
import { SHARE_PAGE_COPY } from "@/lib/roast/share";
import { siteConfig } from "@/lib/config/site";
import { OG_CACHE_HEADERS } from "./cacheHeaders";

export const runtime = "nodejs";

const SIZE = { width: 1200, height: 630 } as const;
// Paper theme of the site (globals.css --ink, --paper, --pen as sRGB). Satori cannot read the site fonts, so type is the default bold sans.
const INK = "#1E2230";
const PAPER = "#FAF6EC";
const PEN = "#D8392B";

/** Share-card image. Unsigned or tampered tokens get a neutral card with no custom text. */
export function GET(request: NextRequest): ImageResponse {
  const card = readCardToken(request.nextUrl.searchParams.get("c"));
  const fix = card && isFixCard(card) ? card : null;
  const scored = card && !isFixCard(card) ? card : null;
  const band = scored ? scoreBand(scored.s) : null;
  const accent = PEN;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PAPER,
          color: INK,
          border: `12px solid ${INK}`,
          padding: "52px 60px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, letterSpacing: 4 }}>
          <div style={{ width: 20, height: 20, borderRadius: 10, background: accent }} />
          {fix ? `FIXED WITH ${siteConfig.name.toUpperCase()}` : "SPECIFICS CHECK"}
        </div>

        {fix ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {fix.x.map((phrase) => (
                <div
                  key={phrase}
                  style={{ display: "flex", fontSize: 52, fontWeight: 800, color: accent, textDecoration: "line-through" }}
                >
                  {phrase}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>{SHARE_PAGE_COPY.fixScore(fix.s, fix.a)}</div>
          </div>
        ) : scored && band ? (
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
                border: `14px solid ${accent}`,
              }}
            >
              <div style={{ display: "flex", fontSize: 120, fontWeight: 800, lineHeight: 1 }}>{Math.round(scored.s)}</div>
              <div style={{ display: "flex", fontSize: 26, opacity: 0.7 }}>/ 100</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 20 }}>
              <div
                style={{
                  display: "flex",
                  alignSelf: "flex-start",
                  fontSize: 34,
                  color: accent,
                  fontWeight: 800,
                  border: `6px solid ${accent}`,
                  padding: "6px 18px",
                  transform: "rotate(-3deg)",
                  textTransform: "uppercase",
                }}
              >
                {band.title}
              </div>
              <div style={{ display: "flex", fontSize: 52, fontWeight: 800, lineHeight: 1.15 }}>{`“${scored.h}”`}</div>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", fontSize: 80, fontWeight: 800, lineHeight: 1.05 }}>How generic is your post?</div>
            <div style={{ display: "flex", fontSize: 36, opacity: 0.75 }}>Paste it. Get a score and a roast. Free.</div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, opacity: 0.8 }}>
          <div>{fix ? SHARE_PAGE_COPY.cta : "Check yours"}</div>
          <div style={{ display: "flex", color: accent, fontWeight: 700 }}>{`${siteConfig.name} · Specifics check`}</div>
        </div>
      </div>
    ),
    { ...SIZE, headers: OG_CACHE_HEADERS },
  );
}
