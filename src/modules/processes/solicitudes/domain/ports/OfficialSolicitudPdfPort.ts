/**
 * DOMAIN PORT (DIP) — OfficialSolicitudPdfPort
 */

import type { OfficialSolicitudPdfPayload } from '../models/OfficialSolicitudForm';

export interface OfficialSolicitudPdfPort {
  generatePdfBlob(payload: OfficialSolicitudPdfPayload): Promise<Blob>;
}
