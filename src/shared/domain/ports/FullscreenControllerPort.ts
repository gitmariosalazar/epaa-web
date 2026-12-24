/**
 * Domain port abstracting Fullscreen API operations for any container element.
 *
 * Clean Architecture (DIP + ISP):
 * Presentation hooks and components depend exclusively on this abstraction,
 * never directly on vendor-prefixed DOM/browser APIs.
 */
export interface FullscreenControllerPort {
  isSupported(): boolean;
  getFullscreenElement(): Element | null;
  request(element: HTMLElement): Promise<void>;
  exit(): Promise<void>;
  subscribe(listener: () => void): () => void;
}
