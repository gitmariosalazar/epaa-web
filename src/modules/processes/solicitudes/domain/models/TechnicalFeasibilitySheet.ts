/**
 * DOMAIN — Official EPAA-SERV Technical Feasibility Sheet Models (Reverse Side)
 *
 * Pure domain contracts representing the institutional "SOLICITUD DE SERVICIOS VARIOS —
 * INFORME DE AGUA POTABLE / INFORME DE ALCANTARILLADO" document signed by the 4 EPAA departments.
 * Strict TypeScript: zero `any`.
 */

export interface WaterTechnicalSheetData {
  readonly enabled: boolean;
  readonly constructionBudgetChecked: boolean;
  readonly constructionBudgetCost: number | null;
  readonly supervisionCostChecked: boolean;
  readonly supervisionCost: number | null;
  readonly waterTotalChecked: boolean;
  readonly waterTotalCost: number | null;
  readonly additionalReportsNote: string;
  readonly averagePressurePsi: number | null;
  readonly existingPipeDiameterMm: string;
  readonly mainNetworkDistanceMeters: number | null;
  readonly mainNetworkMaterial: string;
  readonly mainNetworkStreet: string;
}

export interface SewerTechnicalSheetData {
  readonly enabled: boolean;
  readonly constructionBudgetChecked: boolean;
  readonly constructionBudgetCost: number | null;
  readonly technicalSupervision2PercentChecked: boolean;
  readonly technicalSupervision2PercentCost: number | null;
  readonly sewerTotalChecked: boolean;
  readonly sewerTotalCost: number | null;
  readonly additionalReportsNote: string;
  readonly additionalReportsExtra: string;
  readonly existingManholeHeightMeters: number | null;
  readonly existingPipeDiameterMm: string;
  readonly mainNetworkDistanceMeters: number | null;
  readonly mainNetworkStreet: string;
}

export type InstitutionalSignatureDepartmentKey =
  | 'DPT_AGUA_POTABLE'
  | 'DPT_ALCANTARILLADO'
  | 'JEFE_COMERCIALIZACION'
  | 'DIRECTOR_TECNICO';

export interface InstitutionalSignatureSlot {
  readonly key: InstitutionalSignatureDepartmentKey;
  readonly actionHeader: 'ELABORADO' | 'REVISADO' | 'APROBADO';
  readonly departmentLabel: string;
  readonly signerName: string;
}

export interface TechnicalFeasibilitySheetPayload {
  readonly solicitudNumero: string;
  readonly formSequentialNumber: string;
  readonly issueDate: Date;
  readonly applicantName: string;
  readonly applicantId: string;
  readonly cadastralKey: string;
  readonly inspectionResult: string;
  readonly water: WaterTechnicalSheetData;
  readonly sewer: SewerTechnicalSheetData;
  readonly observations: string;
  readonly signatures: readonly InstitutionalSignatureSlot[];
  readonly logoUrl: string;
}

export const DEFAULT_INSTITUTIONAL_SIGNATURES: readonly InstitutionalSignatureSlot[] =
  Object.freeze([
    {
      key: 'DPT_AGUA_POTABLE',
      actionHeader: 'ELABORADO',
      departmentLabel: 'DPT. AGUA POTABLE',
      signerName: ''
    },
    {
      key: 'DPT_ALCANTARILLADO',
      actionHeader: 'ELABORADO',
      departmentLabel: 'DPT. ALCANTARILLADO',
      signerName: ''
    },
    {
      key: 'JEFE_COMERCIALIZACION',
      actionHeader: 'REVISADO',
      departmentLabel: 'JEFE DE COMERCIALIZACIÓN',
      signerName: ''
    },
    {
      key: 'DIRECTOR_TECNICO',
      actionHeader: 'APROBADO',
      departmentLabel: 'DIRECTOR TÉCNICO',
      signerName: ''
    }
  ]);
