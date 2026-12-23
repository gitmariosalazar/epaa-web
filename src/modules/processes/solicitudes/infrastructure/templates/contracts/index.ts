/**
 * INFRASTRUCTURE COMPOSITION ROOT — Service Contract PDF Templates
 *
 * Central entry point for official EPAA-AA contract PDF templates:
 *   - `WaterServiceContractTemplate`  (EPAA-AA-FCO-07 — Contrato de Agua Potable)
 *   - `SewerServiceContractTemplate`  (EPAA-AA-FCO-08 — Contrato de Canalización)
 */

import type { ServiceContractPdfGeneratorPort } from '../../../domain/ports/ServiceContractPdfPort';
import { WaterServiceContractTemplate } from './agua-potable/WaterServiceContractTemplate';
import { SewerServiceContractTemplate } from './canalizacion/SewerServiceContractTemplate';
import { ServiceContractTemplateRegistry } from './ServiceContractTemplateRegistry';

export { WaterServiceContractTemplate } from './agua-potable/WaterServiceContractTemplate';
export { SewerServiceContractTemplate } from './canalizacion/SewerServiceContractTemplate';
export { ServiceContractTemplateRegistry } from './ServiceContractTemplateRegistry';

export const createDefaultServiceContractPdfGenerator =
  (): ServiceContractPdfGeneratorPort =>
    new ServiceContractTemplateRegistry([
      new WaterServiceContractTemplate(),
      new SewerServiceContractTemplate()
    ]);
