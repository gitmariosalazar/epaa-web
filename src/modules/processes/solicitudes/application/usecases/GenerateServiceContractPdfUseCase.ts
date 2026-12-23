/**
 * APPLICATION — GenerateServiceContractPdfUseCase
 *
 * SRP: Generates a ready-to-preview / ready-to-download institutional service
 *      contract PDF `File` (`EPAA-AA-FCO-07` Agua Potable or `EPAA-AA-FCO-08`
 *      Canalización) from a domain `ServiceContractDocumentPayload`.
 * DIP: Depends exclusively on `ServiceContractPdfGeneratorPort`.
 */

import {
  SERVICE_CONTRACT_DESCRIPTORS,
  type ServiceContractDocumentPayload
} from '../../domain/models/ServiceContractDocument';
import type { ServiceContractPdfGeneratorPort } from '../../domain/ports/ServiceContractPdfPort';

export class GenerateServiceContractPdfUseCase {
  private readonly pdfPort: ServiceContractPdfGeneratorPort;

  constructor(pdfPort: ServiceContractPdfGeneratorPort) {
    this.pdfPort = pdfPort;
  }

  async execute(payload: ServiceContractDocumentPayload): Promise<File> {
    const blob = await this.pdfPort.generatePdfBlob(payload);
    const descriptor = SERVICE_CONTRACT_DESCRIPTORS[payload.contractType];
    const safeNumber = (
      payload.contractNumber ||
      payload.solicitudNumero ||
      'borrador'
    ).replace(/[^a-zA-Z0-9_-]/g, '');

    return new File([blob], `${descriptor.filePrefix}-${safeNumber}.pdf`, {
      type: 'application/pdf',
      lastModified: Date.now()
    });
  }
}
