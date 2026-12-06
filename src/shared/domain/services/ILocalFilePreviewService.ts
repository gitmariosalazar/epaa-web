/**
 * ILocalFilePreviewService
 *
 * Domain port for previewing a locally selected File before upload.
 *
 * SOLID:
 * - DIP: Presentation depends on this interface instead of calling browser
 *        URL.createObjectURL / window.open directly.
 * - OCP: Callers can inject a custom in-app modal previewer or mock in tests.
 * - ISP: Single focused method.
 */
export interface ILocalFilePreviewService {
  preview(file: File): void;
}
