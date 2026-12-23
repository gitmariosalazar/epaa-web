/**
 * DOMAIN PORT (DIP + OCP + ISP) — ServiceContractPdfPort
 *
 * Defines the contract for pluggable institutional PDF templates (Strategy Pattern)
 * and the generator port consumed by Application use cases.
 *
 * Adding a new institutional contract format only requires implementing
 * `IServiceContractPdfTemplate` and registering it in the template registry.
 */

import type {
  ContractTemplateDescriptor,
  ServiceContractDocumentPayload,
  ServiceContractType
} from '../models/ServiceContractDocument';

export interface IServiceContractPdfTemplate {
  readonly descriptor: ContractTemplateDescriptor;
  supports(type: ServiceContractType): boolean;
  renderPdfBlob(payload: ServiceContractDocumentPayload): Promise<Blob>;
}

export interface ServiceContractPdfGeneratorPort {
  listAvailableTemplates(): readonly ContractTemplateDescriptor[];
  generatePdfBlob(payload: ServiceContractDocumentPayload): Promise<Blob>;
}
