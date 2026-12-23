/** Where the ink of a line of handwriting is, column by column, so the pen tip can follow the real letters. */
export interface TextInk {
  columns: readonly { top: number; bottom: number; gap: boolean }[];
  baseline: number;
}

const INKED = 90;

export function textInk(el: HTMLElement, width: number, height: number): TextInk {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width) + 4;
  canvas.height = Math.ceil(height) + 4;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  // Without a canvas the pen still writes, straight along the line.
  if (!context) return { columns: [{ top: height * 0.4, bottom: height * 0.8, gap: false }], baseline: height * 0.8 };
  context.font = getComputedStyle(el).font;
  const baseline = context.measureText("x").fontBoundingBoxAscent;
  context.fillText(el.textContent ?? "", 0, baseline);

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let last = { top: baseline - 8, bottom: baseline };
  const columns = Array.from({ length: canvas.width }, (_, x) => {
    let top = -1;
    let bottom = -1;
    for (let y = 0; y < canvas.height; y++) {
      if ((data[(y * canvas.width + x) * 4 + 3] ?? 0) <= INKED) continue;
      if (top < 0) top = y;
      bottom = y;
    }
    if (top >= 0) last = { top, bottom };
    return { ...last, gap: top < 0 };
  });
  return { columns, baseline };
}
