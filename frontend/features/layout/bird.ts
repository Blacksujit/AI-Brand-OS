const PHONE = "(max-width: 767px)";

/** A moving bird on a journey screen, over the same spot as JourneyScreen's still one: 72px tall on phones, 120px from 768px, 144px on a desk. */
export function journeyBird(desk: boolean) {
  return {
    scale: { desktop: desk ? 0.5625 : 0.469, phone: 0.281 },
    perch: { desktop: desk ? 0.863 : 0.854, phone: 0.84 },
    phone: PHONE,
  };
}
