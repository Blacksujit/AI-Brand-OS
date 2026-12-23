import { pose } from "@/features/bird/geometry";

const INK = "var(--ink)";
const SHEET = "var(--sheet)";
const PEN = "var(--pen)";
/** Wings and tail only (DESIGN.md "The bird"). */
const DEEP = "var(--bird-wing)";
const FAR_WING = "var(--bird-wing-far)";

/** A flat fill with its outline printed slightly off, like a cheap two-colour print. */
function Printed({ d, fill }: { d: string; fill: string }) {
  return (
    <>
      <path d={d} fill={fill} />
      <path d={d} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" transform="translate(4 -4)" />
    </>
  );
}

function Line({ d, width = 5, color = INK }: { d: string; width?: number; color?: string }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}

function Wing({ part, fill }: { part: "near" | "far"; fill: string }) {
  return (
    <g data-part={part} display="none">
      <path data-part={`${part}-fill`} fill={fill} />
      <path data-part={`${part}-ribs`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path data-part={`${part}-line`} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" transform="translate(4 -4)" />
    </g>
  );
}

const STANDING = pose(0, 0, 0);

/** The bird, standing. `drawBird` moves the parts named by `data-part`. */
export function BirdArt() {
  const body = `translate(0 ${STANDING.y})`;
  return (
    <g data-part="squash">
      <g data-part="far-body" transform={body}>
        <Wing part="far" fill={FAR_WING} />
      </g>
      <path data-part="legs" d={STANDING.legs} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      <path data-part="thigh" transform={STANDING.thigh} d="M-22 -44 L42 -44 L30 -6 L-8 -6 Z" fill={INK} />
      <g data-part="body" transform={body}>
        <g data-part="tail">
          <Printed d="M50 -88 L138 -112 L118 -94 L132 -80 L56 -56 Z" fill={DEEP} />
        </g>
        <g data-part="crest">
          <Line d="M0 -134 C-6 -156 0 -172 12 -184 M10 -135 C12 -154 24 -168 42 -172 M20 -132 C30 -146 46 -152 62 -148" />
          <circle cx={13} cy={-186} r={6} fill={INK} />
          <circle cx={45} cy={-172} r={6} fill={INK} />
          <circle cx={65} cy={-147} r={6} fill={INK} />
        </g>
        <Printed d="M-50 -92 C-52 -124 -22 -142 4 -138 C40 -133 62 -104 62 -72 C62 -38 38 -16 4 -16 C-30 -16 -48 -44 -50 -92 Z" fill={PEN} />
        <g data-part="folded-wing">
          <Printed d="M-4 -84 C16 -96 44 -86 48 -58 C28 -40 2 -48 -4 -84 Z" fill={DEEP} />
        </g>
        <path d="M-42 -108 L-60 -108 C-76 -105 -88 -92 -104 -80 C-88 -76 -76 -70 -60 -70 L-42 -72 Z" fill={INK} />
        <Line d="M-98 -81 L-72 -87" width={2.5} color={SHEET} />
        <circle cx={-69} cy={-88} r={4} fill={SHEET} />
        <Line d="M-52 -106 L-52 -73" width={3} color={SHEET} />
        <circle cx={-20} cy={-104} r={13} fill={SHEET} stroke={INK} strokeWidth={3} />
        <circle data-part="pupil" cx={-23.6} cy={-102.4} r={6.2} fill={INK} />
        <Line d="M-37 -127 L-10 -122" />
        <Wing part="near" fill={DEEP} />
      </g>
    </g>
  );
}
