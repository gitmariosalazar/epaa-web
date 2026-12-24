import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { FullscreenControllerPort } from '../../domain/ports/FullscreenControllerPort';
import { getDefaultFullscreenController } from '../../infrastructure/browser/BrowserFullscreenController';

export interface UseFullscreenContainerOptions {
  /** Optional DI override for tests or custom fullscreen adapters (DIP). */
  readonly controller?: FullscreenControllerPort;
  /** Optional callback fired whenever fullscreen state changes. */
  readonly onChange?: (isFullscreen: boolean) => void;
}

export interface UseFullscreenContainerResult<T extends HTMLElement> {
  readonly containerRef: RefObject<T | null>;
  readonly isFullscreen: boolean;
  readonly isSupported: boolean;
  readonly enterFullscreen: () => Promise<void>;
  readonly exitFullscreen: () => Promise<void>;
  readonly toggleFullscreen: () => Promise<void>;
}

/**
 * Reusable presentation ViewModel hook that manages container-level fullscreen
 * so all overlays (legends, filters, side panels, summaries) remain visible
 * inside the browser's Fullscreen Top Layer.
 *
 * Clean Architecture: depends only on FullscreenControllerPort (DIP).
 */
export function useFullscreenContainer<T extends HTMLElement = HTMLDivElement>(
  options?: UseFullscreenContainerOptions
): UseFullscreenContainerResult<T> {
  const controller = useMemo(
    () => options?.controller ?? getDefaultFullscreenController(),
    [options?.controller]
  );

  const onChangeRef = useRef(options?.onChange);
  useEffect(() => {
    onChangeRef.current = options?.onChange;
  }, [options?.onChange]);

  const containerRef = useRef<T | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isSupported = useMemo(() => controller.isSupported(), [controller]);

  useEffect(() => {
    const syncFullscreenState = () => {
      const currentElement = controller.getFullscreenElement();
      const active = Boolean(
        containerRef.current && currentElement === containerRef.current
      );
      setIsFullscreen((prev) => {
        if (prev !== active) {
          onChangeRef.current?.(active);
        }
        return active;
      });
    };

    return controller.subscribe(syncFullscreenState);
  }, [controller]);

  const enterFullscreen = useCallback(async () => {
    const target = containerRef.current;
    if (!target || !isSupported) return;

    try {
      await controller.request(target);
    } catch {
      // Gracefully ignore browser gesture/permission rejections
    }
  }, [controller, isSupported]);

  const exitFullscreen = useCallback(async () => {
    if (!controller.getFullscreenElement()) return;

    try {
      await controller.exit();
    } catch {
      // Gracefully ignore exit errors when document is already exited
    }
  }, [controller]);

  const toggleFullscreen = useCallback(async () => {
    if (
      containerRef.current &&
      controller.getFullscreenElement() === containerRef.current
    ) {
      await exitFullscreen();
      return;
    }
    await enterFullscreen();
  }, [controller, enterFullscreen, exitFullscreen]);

  return {
    containerRef,
    isFullscreen,
    isSupported,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen
  };
}
