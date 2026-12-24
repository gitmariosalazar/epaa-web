import type { FullscreenControllerPort } from '../../domain/ports/FullscreenControllerPort';

interface WebkitFullscreenDocument extends Document {
  readonly webkitFullscreenEnabled?: boolean;
  readonly webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

/**
 * Infrastructure adapter implementing FullscreenControllerPort over the
 * standard W3C Fullscreen API with graceful WebKit/Safari fallbacks.
 *
 * Single Responsibility Principle: isolates all browser vendor-prefix handling
 * and SSR guards from domain/presentation code.
 */
export class BrowserFullscreenController implements FullscreenControllerPort {
  isSupported(): boolean {
    if (typeof document === 'undefined') {
      return false;
    }

    const doc = document as WebkitFullscreenDocument;
    return Boolean(
      doc.fullscreenEnabled ||
        doc.webkitFullscreenEnabled ||
        typeof document.documentElement?.requestFullscreen === 'function' ||
        typeof (document.documentElement as WebkitFullscreenElement | null)
          ?.webkitRequestFullscreen === 'function'
    );
  }

  getFullscreenElement(): Element | null {
    if (typeof document === 'undefined') {
      return null;
    }

    const doc = document as WebkitFullscreenDocument;
    return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  }

  async request(element: HTMLElement): Promise<void> {
    if (typeof element.requestFullscreen === 'function') {
      await element.requestFullscreen();
      return;
    }

    const webkitElement = element as WebkitFullscreenElement;
    if (typeof webkitElement.webkitRequestFullscreen === 'function') {
      await Promise.resolve(webkitElement.webkitRequestFullscreen());
    }
  }

  async exit(): Promise<void> {
    if (typeof document === 'undefined') {
      return;
    }

    const doc = document as WebkitFullscreenDocument;
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
      return;
    }

    if (typeof doc.webkitExitFullscreen === 'function') {
      await Promise.resolve(doc.webkitExitFullscreen());
    }
  }

  subscribe(listener: () => void): () => void {
    if (typeof document === 'undefined') {
      return () => undefined;
    }

    document.addEventListener('fullscreenchange', listener);
    document.addEventListener('webkitfullscreenchange', listener);

    return () => {
      document.removeEventListener('fullscreenchange', listener);
      document.removeEventListener('webkitfullscreenchange', listener);
    };
  }
}

let defaultFullscreenController: FullscreenControllerPort | null = null;

export function getDefaultFullscreenController(): FullscreenControllerPort {
  if (!defaultFullscreenController) {
    defaultFullscreenController = new BrowserFullscreenController();
  }
  return defaultFullscreenController;
}
