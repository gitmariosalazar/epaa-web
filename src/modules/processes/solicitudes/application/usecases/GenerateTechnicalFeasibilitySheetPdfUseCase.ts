/**
 * APPLICATION — GenerateTechnicalFeasibilitySheetPdfUseCase
 *
 * SRP: Produces the ready-to-preview / ready-to-download institutional EPAA-SERV
 *      technical report PDF (with the 4 departmental signature slots).
 * DIP: Depends solely on `TechnicalFeasibilitySheetPdfPort`.
 */

import type { TechnicalFeasibilitySheetPayload } from '../../domain/models/TechnicalFeasibilitySheet';
import type { TechnicalFeasibilitySheetPdfPort } from '../../domain/ports/TechnicalFeasibilitySheetPdfPort';

export class GenerateTechnicalFeasibilitySheetPdfUseCase {
  private readonly pdfPort: TechnicalFeasibilitySheetPdfPort;

  constructor(pdfPort: TechnicalFeasibilitySheetPdfPort) {
    this.pdfPort = pdfPort;
  }

  async execute(payload: TechnicalFeasibilitySheetPayload): Promise<File> {
    const blob = await this.pdfPort.generatePdfBlob(payload);
    const safeCode = (
      payload.solicitudNumero ||
      payload.applicantId ||
      'solicitud'
    ).replace(/[^a-zA-Z0-9_-]/g, '');

    return new File([blob], `informe-epaa-serv-${safeCode}.pdf`, {
      type: 'application/pdf',
      lastModified: Date.now()
    });
  }
}
