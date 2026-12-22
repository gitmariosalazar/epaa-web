/**
 * DOMAIN PORT (DIP) — TechnicalFeasibilitySheetPdfPort
 *
 * Abstracts PDF rendering for the institutional EPAA-SERV technical report sheet
 * (4 departmental signatures).
 */

import type { TechnicalFeasibilitySheetPayload } from '../models/TechnicalFeasibilitySheet';

export interface TechnicalFeasibilitySheetPdfPort {
  generatePdfBlob(payload: TechnicalFeasibilitySheetPayload): Promise<Blob>;
}
