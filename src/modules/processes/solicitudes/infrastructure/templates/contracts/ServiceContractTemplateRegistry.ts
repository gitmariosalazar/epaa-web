/**
 * INFRASTRUCTURE REGISTRY (OCP + DIP) — ServiceContractTemplateRegistry
 *
 * Implements `ServiceContractPdfGeneratorPort` by dispatching PDF generation
 * to registered `IServiceContractPdfTemplate` strategies.
 *
 * Extending the system with new institutional contract templates requires only
 * registering a new strategy instance here — zero changes to Use Cases or UI.
 *
 * Strict TypeScript: zero `any`.
 */

import type {
  ContractTemplateDescriptor,
  ServiceContractDocumentPayload
} from '../../../domain/models/ServiceContractDocument';
import type {
  IServiceContractPdfTemplate,
  ServiceContractPdfGeneratorPort
} from '../../../domain/ports/ServiceContractPdfPort';

export class ServiceContractTemplateRegistry
  implements ServiceContractPdfGeneratorPort
{
  private readonly templates: readonly IServiceContractPdfTemplate[];

  constructor(templates: readonly IServiceContractPdfTemplate[]) {
    this.templates = templates;
  }

  listAvailableTemplates(): readonly ContractTemplateDescriptor[] {
    return this.templates.map((template) => template.descriptor);
  }

  async generatePdfBlob(
    payload: ServiceContractDocumentPayload
  ): Promise<Blob> {
    const strategy = this.templates.find((template) =>
      template.supports(payload.contractType)
    );

    if (!strategy) {
      throw new Error(
        `No existe una plantilla PDF registrada para el tipo de contrato "${payload.contractType}".`
      );
    }

    return strategy.renderPdfBlob(payload);
  }
}
