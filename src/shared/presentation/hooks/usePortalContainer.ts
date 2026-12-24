import { useEffect, useMemo, useState } from 'react';
import type { FullscreenControllerPort } from '../../domain/ports/FullscreenControllerPort';
import { getDefaultFullscreenController } from '../../infrastructure/browser/BrowserFullscreenController';

/**
 * Pure helper resolving the active DOM target for React Portals.
 *
 * When a container is in the browser's Fullscreen Top Layer, elements portaled
 * to `document.body` are hidden underneath it. Mounting portals inside the
 * active `fullscreenElement` guarantees dropdowns, tooltips, and modals stay
 * visible and interactive in fullscreen mode.
 */
export function resolvePortalContainer(
  controller: FullscreenControllerPort = getDefaultFullscreenController()
): HTMLElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const fullscreenElement = controller.getFullscreenElement();
  if (fullscreenElement instanceof HTMLElement) {
    return fullscreenElement;
  }

  return document.body;
}

/**
 * Reusable presentation hook returning the reactive Portal mount target
 * (active fullscreen container when in fullscreen, otherwise `document.body`).
 *
 * Clean Architecture: depends only on FullscreenControllerPort (DIP).
 */
export function usePortalContainer(
  controllerOverride?: FullscreenControllerPort
): HTMLElement | null {
  const controller = useMemo(
    () => controllerOverride ?? getDefaultFullscreenController(),
    [controllerOverride]
  );

  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(
    () => resolvePortalContainer(controller)
  );

  useEffect(() => {
    const syncPortalContainer = () => {
      setPortalContainer(resolvePortalContainer(controller));
    };

    return controller.subscribe(syncPortalContainer);
  }, [controller]);

  return portalContainer;
}
