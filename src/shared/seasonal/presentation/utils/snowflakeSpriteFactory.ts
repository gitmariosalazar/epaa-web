/**
 * Pure presentation helper (SRP): pre-renders crisp snowflake variants onto
 * small offscreen canvases so the animation loop only performs fast
 * `ctx.drawImage()` blits instead of hundreds of path/shadowBlur operations per frame.
 */

export interface SnowflakeSpriteSet {
  readonly variants: readonly HTMLCanvasElement[];
}

const VARIANT_SIZES = [2.0, 3.0, 4.0] as const;

function createSingleSnowflakeSprite(
  size: number,
  isDark: boolean,
  dpr: number
): HTMLCanvasElement {
  const padding = Math.ceil(size * 2.4);
  const logicalSize = Math.ceil(size * 2 + padding * 2);

  const sprite = document.createElement('canvas');
  sprite.width = Math.round(logicalSize * dpr);
  sprite.height = Math.round(logicalSize * dpr);

  const ctx = sprite.getContext('2d');
  if (!ctx) return sprite;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const center = logicalSize / 2;

  const rgb = isDark ? '255, 255, 255' : '100, 116, 139';
  const shadowColor = isDark
    ? 'rgba(255, 255, 255, 0.55)'
    : 'rgba(71, 85, 105, 0.2)';

  ctx.translate(center, center);
  ctx.strokeStyle = `rgb(${rgb})`;
  ctx.fillStyle = `rgba(${rgb}, 0.9)`;
  ctx.lineWidth = Math.max(0.75, size * 0.28);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = shadowColor;
  ctx.shadowBlur = isDark ? (size > 2.8 ? 4 : 2) : 1;

  const arms = 6;
  for (let i = 0; i < arms; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / arms);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size);
    ctx.stroke();

    if (size > 2.2) {
      const branchStart = size * 0.45;
      const branchLength = size * 0.38;

      ctx.beginPath();
      ctx.moveTo(0, -branchStart);
      ctx.lineTo(-branchLength * 0.55, -branchStart - branchLength * 0.35);
      ctx.moveTo(0, -branchStart);
      ctx.lineTo(branchLength * 0.55, -branchStart - branchLength * 0.35);
      ctx.stroke();
    }

    if (size > 2.6) {
      ctx.beginPath();
      ctx.arc(0, -size, size * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
  ctx.fill();

  return sprite;
}

export function buildSnowflakeSpriteSet(
  isDark: boolean,
  dpr: number
): SnowflakeSpriteSet {
  const clampedDpr = Math.min(Math.max(dpr, 1), 2);
  return {
    variants: VARIANT_SIZES.map((size) =>
      createSingleSnowflakeSprite(size, isDark, clampedDpr)
    )
  };
}
