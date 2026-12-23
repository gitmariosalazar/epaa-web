/**
 * DOMAIN — Official EPAA-AA Service Contract Document Models
 *
 * Pure domain contracts representing the institutional EPAA-AA legal contracts:
 *   - `AGUA_POTABLE`: CONTRATO DE AGUA POTABLE (Código EPAA-AA-FCO-07, Versión 00)
 *   - `CANALIZACION`: FORMATO DE CONTRATO DE CANALIZACIÓN (Código EPAA-AA-FCO-08, Versión 00)
 *
 * Strict TypeScript: zero `any`.
 */

export type ServiceContractType = 'AGUA_POTABLE' | 'CANALIZACION';

export type ContractModality = 'INICIAL' | 'RENOVACION';

export type WaterConnectionDiameterOption = '1/2"' | '3/4"' | '1"';

export interface ContractTemplateDescriptor {
  readonly type: ServiceContractType;
  readonly code: string;
  readonly headerTitle: string;
  readonly displayName: string;
  readonly shortDescription: string;
  readonly documentDate: string;
  readonly version: string;
  readonly filePrefix: string;
}

export interface ContractApplicantInfo {
  readonly personType: 'NATURAL' | 'JURIDICA';
  readonly fullName: string;
  readonly identification: string;
  readonly phone: string;
  readonly familyLoads: string;
}

export interface ContractLocationInfo {
  readonly address: string;
  readonly parish: string;
  readonly sector: string;
  readonly street: string;
  readonly reference: string;
  readonly accountNumber: string;
  readonly tariffName: string;
  readonly roadSurfaceNote: string;
}

export interface ContractTechnicalInfo {
  readonly waterDiameter: WaterConnectionDiameterOption;
  readonly sewerDimension: string;
}

export interface ContractFinancialBreakdown {
  /** Derecho de conexión (FCO-07) / Derechos (FCO-08) */
  readonly connectionFee: number;
  /** Materiales + Mano de Obra (Instalación en FCO-07) */
  readonly materialCost: number;
  readonly laborCost: number;
  readonly installationCost: number;
  /** Subtotal antes de IVA y Comercialización */
  readonly subtotal: number;
  readonly ivaAmount: number;
  readonly commercializationFee: number;
  /** Total del contrato de agua potable (derecho + instalación + IVA + comercialización) */
  readonly waterGrandTotal: number;
  /** Total del contrato de canalización (derechos + IVA + comercialización) */
  readonly sewerGrandTotal: number;
}

export interface ServiceContractDocumentPayload {
  readonly contractType: ServiceContractType;
  readonly contractNumber: string;
  readonly solicitudNumero: string;
  readonly modality: ContractModality;
  readonly issueDate: Date;
  readonly legalRepresentative: string;
  readonly delegateName: string;
  readonly applicant: ContractApplicantInfo;
  readonly location: ContractLocationInfo;
  readonly technical: ContractTechnicalInfo;
  readonly financial: ContractFinancialBreakdown;
  readonly logoUrl: string;
}

export const DEFAULT_EPAA_LEGAL_REPRESENTATIVE =
  'Ing. Galo Aníbal Tipaz López';

export const DEFAULT_EPAA_DELEGATE_NAME = 'JEFATURA DE COMERCIALIZACIÓN';

export const SERVICE_CONTRACT_DESCRIPTORS: Readonly<
  Record<ServiceContractType, ContractTemplateDescriptor>
> = Object.freeze({
  AGUA_POTABLE: Object.freeze({
    type: 'AGUA_POTABLE',
    code: 'EPAA-AA-FCO-07',
    headerTitle: 'CONTRATO DE AGUA POTABLE',
    displayName: 'Contrato de Agua Potable',
    shortDescription: 'Formato oficial EPAA-AA-FCO-07 (3 páginas)',
    documentDate: '22/ NOVIEMBRE/ 2019',
    version: '00',
    filePrefix: 'contrato-agua-potable'
  }),
  CANALIZACION: Object.freeze({
    type: 'CANALIZACION',
    code: 'EPAA-AA-FCO-08',
    headerTitle: 'FORMATO DE CONTRATO DE CANALIZACIÓN',
    displayName: 'Contrato de Canalización',
    shortDescription: 'Formato oficial EPAA-AA-FCO-08 (2 páginas)',
    documentDate: '22/ NOVIEMBRE/ 2019',
    version: '00',
    filePrefix: 'contrato-canalizacion'
  })
});

export const ALL_SERVICE_CONTRACT_TYPES: readonly ServiceContractType[] =
  Object.freeze(['AGUA_POTABLE', 'CANALIZACION']);
