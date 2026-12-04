import { Nanum_Pen_Script, Sofia_Sans_Extra_Condensed } from "next/font/google";

/** Headline face: same family as the site's Sofia Sans, condensed for a very large, tight title. */
export const headlineFont = Sofia_Sans_Extra_Condensed({ subsets: ["latin"], weight: "800", display: "swap" });

/** The editor's red pen. Only for marks on the post (score, verdict, notes), never for UI or body text. */
export const penFont = Nanum_Pen_Script({ subsets: ["latin"], weight: "400", display: "swap" });
