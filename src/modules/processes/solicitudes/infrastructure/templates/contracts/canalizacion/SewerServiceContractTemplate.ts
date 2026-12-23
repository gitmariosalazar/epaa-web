/**
 * INFRASTRUCTURE TEMPLATE STRATEGY — SewerServiceContractTemplate (EPAA-AA-FCO-08)
 *
 * SRP: Implements `IServiceContractPdfTemplate` for "FORMATO DE CONTRATO DE CANALIZACIÓN"
 *      (`EPAA-AA-FCO-08`) by delegating JSX layout to `SewerServiceContractDocument`.
 * Strict TypeScript: zero `any`.
 */

import { pdf } from '@react-pdf/renderer';
import {
  SERVICE_CONTRACT_DESCRIPTORS,
  type ServiceContractDocumentPayload,
  type ServiceContractType
} from '../../../../domain/models/ServiceContractDocument';
import type { IServiceContractPdfTemplate } from '../../../../domain/ports/ServiceContractPdfPort';
import { createSewerServiceContractDocument } from './SewerServiceContractDocument';

export class SewerServiceContractTemplate
  implements IServiceContractPdfTemplate
{
  readonly descriptor = SERVICE_CONTRACT_DESCRIPTORS.CANALIZACION;

  supports(type: ServiceContractType): boolean {
    return type === 'CANALIZACION';
  }

  async renderPdfBlob(payload: ServiceContractDocumentPayload): Promise<Blob> {
    return pdf(createSewerServiceContractDocument(payload)).toBlob();
  }
}
