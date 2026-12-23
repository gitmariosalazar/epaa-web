/**
 * INFRASTRUCTURE TEMPLATE STRATEGY — WaterServiceContractTemplate (EPAA-AA-FCO-07)
 *
 * SRP: Implements `IServiceContractPdfTemplate` for "CONTRATO DE AGUA POTABLE"
 *      (`EPAA-AA-FCO-07`) by delegating JSX layout to `WaterServiceContractDocument`.
 * Strict TypeScript: zero `any`.
 */

import { pdf } from '@react-pdf/renderer';
import {
  SERVICE_CONTRACT_DESCRIPTORS,
  type ServiceContractDocumentPayload,
  type ServiceContractType
} from '../../../../domain/models/ServiceContractDocument';
import type { IServiceContractPdfTemplate } from '../../../../domain/ports/ServiceContractPdfPort';
import { createWaterServiceContractDocument } from './WaterServiceContractDocument';

export class WaterServiceContractTemplate
  implements IServiceContractPdfTemplate
{
  readonly descriptor = SERVICE_CONTRACT_DESCRIPTORS.AGUA_POTABLE;

  supports(type: ServiceContractType): boolean {
    return type === 'AGUA_POTABLE';
  }

  async renderPdfBlob(payload: ServiceContractDocumentPayload): Promise<Blob> {
    return pdf(createWaterServiceContractDocument(payload)).toBlob();
  }
}
