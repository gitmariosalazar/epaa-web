import type {
  SewerInspectionDetailDto,
  SubmitInspectionReportDto,
  WaterInspectionDetailDto
} from '../dto/submit-inspection-report.dto';
import type {
  ReportServiceType,
  RoadSurfaceType,
  SewerCollectorMaterial,
  SewerSystemType,
  WaterMainMaterial
} from '../enums/ReportServiceEnums';

export interface InspectionReportFormInput {
  readonly workOrderId: string;
  readonly solicitudId: string;
  readonly technicianId: string;
  readonly serviceType: ReportServiceType;
  readonly roadSurfaceType: RoadSurfaceType;
  readonly requiresStreetCrossing: boolean;
  readonly result: string;
  readonly networkDistanceM: string;
  readonly terrainConditions: string;
  readonly observations: string;
  readonly materialCost: string;
  readonly laborCost: string;
  readonly completedStatus: string;
  // Agua potable
  readonly connectionDiameter: string;
  readonly waterMainMaterial: WaterMainMaterial | '';
  readonly estimatedPressurePsi: string;
  // Alcantarillado
  readonly sewerSystemType: SewerSystemType;
  readonly sewerPipeDiameter: string;
  readonly collectorDepthMeters: string;
  readonly gravityDischarge: boolean;
  readonly requiresInspectionBox: boolean;
  readonly collectorMainMaterial: SewerCollectorMaterial | '';
}

export interface InspectionReportBuildSuccess {
  readonly ok: true;
  readonly dto: SubmitInspectionReportDto;
}

export interface InspectionReportBuildFailure {
  readonly ok: false;
  readonly error: string;
}

export type InspectionReportBuildResult =
  | InspectionReportBuildSuccess
  | InspectionReportBuildFailure;

interface ServiceDetailBuildSuccess {
  readonly ok: true;
  readonly waterDetail: WaterInspectionDetailDto | null;
  readonly sewerDetail: SewerInspectionDetailDto | null;
  readonly legacyConnectionDiameter?: string;
}

type ServiceDetailBuildResult =
  | ServiceDetailBuildSuccess
  | InspectionReportBuildFailure;

interface IInspectionFormDetailStrategy {
  readonly serviceType: ReportServiceType;
  build(
    input: InspectionReportFormInput,
    isFeasible: boolean
  ): ServiceDetailBuildResult;
}

const parseOptionalNonNegative = (
  raw: string,
  label: string
): { readonly ok: true; readonly value?: number } | InspectionReportBuildFailure => {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return {
      ok: false,
      error: `${label} debe ser un número mayor o igual a 0.`
    };
  }
  return { ok: true, value: parsed };
};

const waterInspectionFormStrategy: IInspectionFormDetailStrategy = {
  serviceType: 'AGUA_POTABLE',
  build(input, isFeasible): ServiceDetailBuildResult {
    const diameter = input.connectionDiameter.trim();
    const pressureResult = parseOptionalNonNegative(
      input.estimatedPressurePsi,
      'La presión estimada (PSI)'
    );
    if (!pressureResult.ok) return pressureResult;

    const hasAnyWaterField = Boolean(
      diameter || input.waterMainMaterial || pressureResult.value !== undefined
    );

    if (!isFeasible && !hasAnyWaterField) {
      return { ok: true, waterDetail: null, sewerDetail: null };
    }

    if (!diameter) {
      return {
        ok: false,
        error:
          'El diámetro de conexión es obligatorio para informes de Agua Potable.'
      };
    }

    return {
      ok: true,
      waterDetail: {
        connectionDiameter: diameter,
        waterMainMaterial: input.waterMainMaterial || null,
        estimatedPressurePsi: pressureResult.value ?? null
      },
      sewerDetail: null,
      legacyConnectionDiameter: diameter
    };
  }
};

const sewerInspectionFormStrategy: IInspectionFormDetailStrategy = {
  serviceType: 'ALCANTARILLADO',
  build(input, isFeasible): ServiceDetailBuildResult {
    const pipeDiameter = input.sewerPipeDiameter.trim();
    const depthRaw = input.collectorDepthMeters.trim();
    const hasAnySewerField = Boolean(
      pipeDiameter || depthRaw || input.collectorMainMaterial
    );

    if (!isFeasible && !hasAnySewerField) {
      return { ok: true, waterDetail: null, sewerDetail: null };
    }

    if (!pipeDiameter) {
      return {
        ok: false,
        error:
          'El diámetro de tubería es obligatorio para informes de Alcantarillado.'
      };
    }

    if (!depthRaw) {
      return {
        ok: false,
        error:
          'La profundidad del colector (m) es obligatoria para informes de Alcantarillado.'
      };
    }

    const depth = Number(depthRaw);
    if (!Number.isFinite(depth) || depth <= 0) {
      return {
        ok: false,
        error: 'La profundidad del colector (m) debe ser un número mayor a 0.'
      };
    }

    return {
      ok: true,
      waterDetail: null,
      sewerDetail: {
        systemType: input.sewerSystemType,
        pipeDiameter,
        collectorDepthMeters: depth,
        gravityDischarge: input.gravityDischarge,
        requiresInspectionBox: input.requiresInspectionBox,
        collectorMainMaterial: input.collectorMainMaterial || null
      }
    };
  }
};

const DETAIL_STRATEGIES: Readonly<
  Record<ReportServiceType, IInspectionFormDetailStrategy>
> = Object.freeze({
  AGUA_POTABLE: waterInspectionFormStrategy,
  ALCANTARILLADO: sewerInspectionFormStrategy
});

/**
 * Pure domain policy (SRP / OCP / DIP) that validates the inspection form
 * according to the selected `ReportServiceType` and produces a strict
 * `SubmitInspectionReportDto` matching the backend contract 1:1.
 */
export const buildSubmitInspectionReportDto = (
  input: InspectionReportFormInput
): InspectionReportBuildResult => {
  if (!input.workOrderId.trim()) {
    return {
      ok: false,
      error: 'No se encontró el ID de la orden de trabajo. Recargue la página.'
    };
  }
  if (!input.result.trim()) {
    return {
      ok: false,
      error: 'Debe seleccionar el dictamen técnico de la inspección.'
    };
  }

  const distanceResult = parseOptionalNonNegative(
    input.networkDistanceM,
    'La distancia a la red (m)'
  );
  if (!distanceResult.ok) return distanceResult;

  const materialResult = parseOptionalNonNegative(
    input.materialCost,
    'El costo de materiales'
  );
  if (!materialResult.ok) return materialResult;

  const laborResult = parseOptionalNonNegative(
    input.laborCost,
    'El costo de mano de obra'
  );
  if (!laborResult.ok) return laborResult;

  const normalizedResult = input.result.trim();
  const isFeasible = normalizedResult.toUpperCase() === 'FACTIBLE';
  const strategy = DETAIL_STRATEGIES[input.serviceType];
  const detailResult = strategy.build(input, isFeasible);

  if (!detailResult.ok) {
    return detailResult;
  }

  return {
    ok: true,
    dto: {
      workOrderId: input.workOrderId.trim(),
      solicitudId: input.solicitudId.trim(),
      technicianId: input.technicianId.trim(),
      serviceType: input.serviceType,
      roadSurfaceType: input.roadSurfaceType,
      requiresStreetCrossing: input.requiresStreetCrossing,
      result: normalizedResult,
      networkDistanceM: distanceResult.value,
      connectionDiameter: detailResult.legacyConnectionDiameter,
      terrainConditions: input.terrainConditions.trim() || undefined,
      observations: input.observations.trim() || undefined,
      materialCost: materialResult.value,
      laborCost: laborResult.value,
      waterDetail: detailResult.waterDetail,
      sewerDetail: detailResult.sewerDetail,
      completedStatus: input.completedStatus
    }
  };
};
