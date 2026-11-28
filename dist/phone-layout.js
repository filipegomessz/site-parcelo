import { transitionPose } from './money-transition.js';
// Camera-space crop only: no mesh simplification, lower DPR or texture resizing.
// Up to 1100px (phone and tablet, Plano 35): standing screens start the cash 20% smaller and
// drop it, with the photograph, at least 17% of the stage and as far as needed to clear the
// opening copy (textBottom = bottom of .hero-copy-left, measured in app.js). celular.css moves
// the photograph by the same amount through --photo-drop. The phone is centered over the space
// left above the reading card (reserve = tallest card plus its margins, measured in app.js).
// Lying screens use the desktop composition: photograph shifted right, phone centered,
// cards beside it. Desktop (above 1100px) keeps its original numbers.
export function compactPhone(width, height, reserve) {
  if (width > height) return { endHeight: height * .76, endY: height / 2 + 6 };
  const share = width <= 700 ? .55 + .03 * Math.max(0, Math.min(1, (height - 640) / 100)) : .56;
  const endHeight = height * share;
  const top = 40 + Math.max(0, (height - 40 - reserve - endHeight) / 2);
  return { endHeight, endY: top + endHeight / 2 };
}
export function photoDrop(height, scale, startHeight, textBottom) {
  const base = height * .17, center = (height - 941 * scale) / 2 + 285 * scale + base;
  return base + Math.max(0, textBottom + 12 + startHeight * .4 - center);
}
export function sceneLayout(width, height, compact, halfSize, moneyHalfSize = halfSize, reserve = height * .3, textBottom = height * .4) {
  const scale = Math.max(width / 1672, height / 941);
  const standing = compact && height >= width;
  const startX = (width - 1672 * scale) / 2 + 840 * scale + (standing ? 0 : width * .185);
  const startHeight = Math.min(330 * scale, height * .43, width * .82) * (standing ? .8 : 1);
  const drop = standing ? photoDrop(height, scale, startHeight, textBottom) : 0;
  const startY = (height - 941 * scale) / 2 + 285 * scale + drop;
  const phone = compact ? compactPhone(width, height, reserve) : null;
  const endHeight = compact ? phone.endHeight : Math.min(height * (height <= 700 ? .70 : .78), width * .58);
  const endY = compact ? phone.endY : height * .53;
  const focal = height / (2 * Math.tan(32 * Math.PI / 360));
  // Conservative bounds for every Y rotation and the complete X/Z tilt range.
  // Euler XYZ applies Z, then Y, then X to each point.
  const zX = halfSize.x + halfSize.y * Math.sin(.09);
  const zY = halfSize.y + halfSize.x * Math.sin(.09);
  const sweepX = Math.hypot(zX, halfSize.z);
  const sweepY = zY + sweepX * Math.sin(.035) + .008;
  const sweepZ = sweepX + zY * Math.sin(.035);
  let left = width, right = 0, top = height, bottom = 0;
  // Projected edges are ratios of affine functions of approach progress, so
  // endpoint extrema contain the entire trajectory, not just sampled poses.
  for (const [cx, cy, pixels] of [[startX, startY, startHeight], [width / 2, endY, endHeight]]) {
    for (const dx of [-sweepX, sweepX]) for (const dy of [-sweepY, sweepY]) for (const dz of [-sweepZ, sweepZ]) {
      const denominator = 1 - dz * pixels / focal;
      if (denominator <= 0) return { startX, startY, startHeight, endHeight, endY, focal, drop, crop: { x: 0, y: 0, width, height } };
      const x = width / 2 + (cx - width / 2 + dx * pixels) / denominator;
      const y = height / 2 + (cy - height / 2 + dy * pixels) / denominator;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  // Cash rotates in all three axes. Its enclosing sphere bounds every pose
  // until the exchange finishes, without enlarging the final phone crop.
  const radius = Math.hypot(moneyHalfSize.x, moneyHalfSize.y, moneyHalfSize.z);
  const cashEnd = transitionPose(.358).approach;
  for (const p of [0, cashEnd]) {
    const cx = startX + (width / 2 - startX) * p;
    const cy = startY + (endY - startY) * p;
    const pixels = startHeight + (endHeight - startHeight) * p;
    for (const dx of [-radius, radius]) for (const dy of [-radius - .008, radius + .008]) for (const dz of [-radius, radius]) {
      const denominator = 1 - dz * pixels / focal;
      const x = width / 2 + (cx - width / 2 + dx * pixels) / denominator;
      const y = height / 2 + (cy - height / 2 + dy * pixels) / denominator;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  left = Math.max(0, Math.floor(left - 16)); top = Math.max(0, Math.floor(top - 16));
  right = Math.min(width, Math.ceil(right + 16)); bottom = Math.min(height, Math.ceil(bottom + 16));
  return { startX, startY, startHeight, endHeight, endY, focal, drop, crop: { x: left, y: top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) } };
}
