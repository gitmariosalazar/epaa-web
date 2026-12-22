import React, { useEffect, useRef } from 'react';
import { buildSnowflakeSpriteSet } from '../utils/snowflakeSpriteFactory';
import '../styles/Seasonal.css';

interface Snowflake {
  x: number;
  y: number;
  variantIndex: number;
  drawSize: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swingAngle: number;
  swingSpeed: number;
  rotation: number;
  rotationSpeed: number;
}

export interface SnowCanvasProps {
  flakeCount?: number;
}

// 30fps is visually identical for gentle falling snow while cutting CPU/GPU work by 50%.
const TARGET_FRAME_INTERVAL_MS = 1000 / 30;

export const SnowCanvas: React.FC<SnowCanvasProps> = React.memo(
  ({ flakeCount = 55 }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      let animationFrameId = 0;
      let resizeTimeoutId: ReturnType<typeof setTimeout> | null = null;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      let width = window.innerWidth;
      let height = window.innerHeight;
      let isDark = document.documentElement.classList.contains('dark');
      let sprites = buildSnowflakeSpriteSet(isDark, dpr);

      const setupCanvasSize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sprites = buildSnowflakeSpriteSet(isDark, dpr);
      };

      setupCanvasSize();

      const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => {
        const variantIndex = Math.floor(
          Math.random() * sprites.variants.length
        );
        const sprite = sprites.variants[variantIndex];
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          variantIndex,
          drawSize: sprite.width / dpr,
          speedY: Math.random() * 1.4 + 0.55,
          speedX: (Math.random() - 0.5) * 0.35,
          opacity: Math.random() * 0.4 + 0.35,
          swingAngle: Math.random() * Math.PI * 2,
          swingSpeed: Math.random() * 0.018 + 0.008,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.015
        };
      });

      let lastFrameTime = performance.now();

      const render = (now: number) => {
        animationFrameId = requestAnimationFrame(render);

        const elapsed = now - lastFrameTime;
        if (elapsed < TARGET_FRAME_INTERVAL_MS) return;

        // Scale movement by elapsed time relative to 60fps so speed stays constant at 30fps
        const step = Math.min(elapsed / 16.667, 3);
        lastFrameTime = now - (elapsed % TARGET_FRAME_INTERVAL_MS);

        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];

          f.swingAngle += f.swingSpeed * step;
          const wind = Math.sin(f.swingAngle) * 0.55;

          f.y += f.speedY * step;
          f.x += (f.speedX + wind) * step;
          f.rotation += f.rotationSpeed * step;

          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          else if (f.x < -10) f.x = width + 10;

          const currentOpacity = isDark
            ? f.opacity
            : Math.min(1, f.opacity + 0.32);

          const sprite = sprites.variants[f.variantIndex];
          const half = f.drawSize / 2;

          ctx.globalAlpha = currentOpacity;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rotation);
          ctx.drawImage(sprite, -half, -half, f.drawSize, f.drawSize);
          ctx.restore();
        }

        ctx.globalAlpha = 1;
      };

      animationFrameId = requestAnimationFrame(render);

      const handleResize = () => {
        if (resizeTimeoutId) clearTimeout(resizeTimeoutId);
        resizeTimeoutId = setTimeout(setupCanvasSize, 150);
      };

      const handleVisibilityChange = () => {
        if (document.hidden) {
          cancelAnimationFrame(animationFrameId);
        } else {
          lastFrameTime = performance.now();
          animationFrameId = requestAnimationFrame(render);
        }
      };

      const themeObserver = new MutationObserver(() => {
        const nextIsDark = document.documentElement.classList.contains('dark');
        if (nextIsDark !== isDark) {
          isDark = nextIsDark;
          sprites = buildSnowflakeSpriteSet(isDark, dpr);
        }
      });

      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });

      window.addEventListener('resize', handleResize, { passive: true });
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        cancelAnimationFrame(animationFrameId);
        if (resizeTimeoutId) clearTimeout(resizeTimeoutId);
        themeObserver.disconnect();
        window.removeEventListener('resize', handleResize);
        document.removeEventListener(
          'visibilitychange',
          handleVisibilityChange
        );
      };
    }, [flakeCount]);

    return (
      <canvas
        ref={canvasRef}
        className="seasonal-snow-canvas"
        aria-hidden="true"
      />
    );
  }
);

SnowCanvas.displayName = 'SnowCanvas';
