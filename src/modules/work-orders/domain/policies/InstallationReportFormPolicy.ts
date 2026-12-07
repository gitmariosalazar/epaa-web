import type {
  BoxCoverMaterial,
  JunctionType,
  MeterLocation,
  PipeMaterial,
  ReportServiceType,
  RoadSurfaceType,
  SewerSystemType
} from '@/modules/processes/solicitudes/domain/enums/ReportServiceEnums';
import type {
  SewerInstallationDetailDto,
  SubmitInstallationReportCommand,
  WaterInstallationDetailDto
} from '../schemas/dto/commands/submit-installation-report.command';

export type InstallationResult = 'EXITOSO' | 'FALLIDA';

export interface InstallationReportFormInput {
  readonly workOrderId: string;
  readonly serviceType: ReportServiceType;
  readonly result: InstallationResult;
  readonly finalConditions: string;
  readonly observations: string;
  readonly gpsLongitude: number | null;
  readonly gpsLatitude: number | null;
  // Agua potable
  readonly meterNumber: string;
  readonly meterBrand: string;
  readonly meterModel: string;
  readonly initialReading: string;
  readonly securitySeal: string;
  readonly connectionDiameter: string;
  readonly networkPressurePsi: string;
  readonly meterLocation: MeterLocation;
  // Alcantarillado
  readonly sewerSystemType: SewerSystemType;
  readonly sewerPipeDiameter: string;
  readonly pipeMaterial: PipeMaterial;
  readonly connectionLengthMeters: string;
  readonly junctionDepthMeters: string;
  readonly junctionType: JunctionType;
  readonly hasInspectionBox: boolean;
  readonly inspectionBoxDimension: string;
  readonly boxCoverMaterial: BoxCoverMaterial | '';
  readonly intervenedSurfaceType: RoadSurfaceType;
  readonly requiresSurfaceRestoration: boolean;
  readonly junctionLongitude: string;
  readonly junctionLatitude: string;
}

export interface InstallationReportBuildSuccess {
  readonly ok: true;
  readonly command: SubmitInstallationReportCommand;
}

export interface InstallationReportBuildFailure {
  readonly ok: false;
  readonly error: string;
}

export type InstallationReportBuildResult =
  | InstallationReportBuildSuccess
  | InstallationReportBuildFailure;

interface ServiceDetailBuildSuccess {
  readonly ok: true;
  readonly waterDetail: WaterInstallationDetailDto | null;
  readonly sewerDetail: SewerInstallationDetailDto | null;
  readonly legacyWaterFields?: {
    readonly meterNumber: string;
    readonly initialReading: number;
    readonly securitySeal: string;
    readonly connectionDiameter: string;
    readonly geomMeter?: string;
  };
}

type ServiceDetailBuildResult =
  | ServiceDetailBuildSuccess
  | InstallationReportBuildFailure;

interface IInstallationFormDetailStrategy {
  readonly serviceType: ReportServiceType;
  build(
    input: InstallationReportFormInput,
    primaryPointWkt: string | undefined
  ): ServiceDetailBuildResult;
}

const buildPointWkt = (
  longitude: number | null,
  latitude: number | null
): string | undefined => {
  if (
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    typeof latitude === 'number' &&
    Number.isFinite(latitude)
  ) {
    return `POINT(${longitude} ${latitude})`;
  }
  return undefined;
};

const parseOptionalPointWkt = (
  lngRaw: string,
  latRaw: string,
  label: string
):
  | { readonly ok: true; readonly wkt: string | null }
  | InstallationReportBuildFailure => {
  const lngTrimmed = lngRaw.trim();
  const latTrimmed = latRaw.trim();
  if (!lngTrimmed && !latTrimmed) {
    return { ok: true, wkt: null };
  }
  if (!lngTrimmed || !latTrimmed) {
    return {
      ok: false,
      error: `Para ${label} debe ingresar tanto longitud como latitud.`
    };
  }
  const lng = Number(lngTrimmed);
  const lat = Number(latTrimmed);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return {
      ok: false,
      error: `Las coordenadas de ${label} deben ser valores numéricos válidos.`
    };
  }
  return { ok: true, wkt: `POINT(${lng} ${lat})` };
};

const waterInstallationFormStrategy: IInstallationFormDetailStrategy = {
  serviceType: 'AGUA_POTABLE',
  build(input, primaryPointWkt): ServiceDetailBuildResult {
    if (input.result !== 'EXITOSO') {
      return { ok: true, waterDetail: null, sewerDetail: null };
    }

    const meterNumber = input.meterNumber.trim();
    if (!meterNumber) {
      return {
        ok: false,
        error: 'El número de medidor es obligatorio para Agua Potable.'
      };
    }

    const securitySeal = input.securitySeal.trim();
    if (!securitySeal) {
      return {
        ok: false,
        error: 'El sello de seguridad es obligatorio para Agua Potable.'
      };
    }

    const connectionDiameter = input.connectionDiameter.trim();
    if (!connectionDiameter) {
      return {
        ok: false,
        error: 'El diámetro de conexión es obligatorio para Agua Potable.'
      };
    }

    const initialReadingRaw = input.initialReading.trim();
    const initialReading =
      initialReadingRaw === '' ? 0 : Number(initialReadingRaw);
    if (!Number.isFinite(initialReading) || initialReading < 0) {
      return {
        ok: false,
        error: 'La lectura inicial debe ser un número mayor o igual a 0.'
      };
    }

    let networkPressurePsi: number | null = null;
    if (input.networkPressurePsi.trim()) {
      const parsedPressure = Number(input.networkPressurePsi.trim());
      if (!Number.isFinite(parsedPressure) || parsedPressure < 0) {
        return {
          ok: false,
          error: 'La presión de red (PSI) debe ser un número mayor o igual a 0.'
        };
      }
      networkPressurePsi = parsedPressure;
    }

    const waterDetail: WaterInstallationDetailDto = {
      meterNumber,
      meterBrand: input.meterBrand.trim() || null,
      meterModel: input.meterModel.trim() || null,
      initialReading,
      securitySeal,
      connectionDiameter,
      networkPressurePsi,
      meterLocation: input.meterLocation,
      geomMeter: primaryPointWkt ?? null
    };

    return {
      ok: true,
      waterDetail,
      sewerDetail: null,
      legacyWaterFields: {
        meterNumber,
        initialReading,
        securitySeal,
        connectionDiameter,
        geomMeter: primaryPointWkt
      }
    };
  }
};

const sewerInstallationFormStrategy: IInstallationFormDetailStrategy = {
  serviceType: 'ALCANTARILLADO',
  build(input, primaryPointWkt): ServiceDetailBuildResult {
    if (input.result !== 'EXITOSO') {
      return { ok: true, waterDetail: null, sewerDetail: null };
    }

    const pipeDiameter = input.sewerPipeDiameter.trim();
    if (!pipeDiameter) {
      return {
        ok: false,
        error: 'El diámetro de tubería es obligatorio para Alcantarillado.'
      };
    }

    const lengthRaw = input.connectionLengthMeters.trim();
    const connectionLengthMeters = Number(lengthRaw);
    if (
      !lengthRaw ||
      !Number.isFinite(connectionLengthMeters) ||
      connectionLengthMeters <= 0
    ) {
      return {
        ok: false,
        error: 'La longitud de la acometida (m) debe ser un número mayor a 0.'
      };
    }

    let junctionDepthMeters: number | null = null;
    if (input.junctionDepthMeters.trim()) {
      const parsedDepth = Number(input.junctionDepthMeters.trim());
      if (!Number.isFinite(parsedDepth) || parsedDepth <= 0) {
        return {
          ok: false,
          error: 'La profundidad del empalme (m) debe ser un número mayor a 0.'
        };
      }
      junctionDepthMeters = parsedDepth;
    }

    const junctionPointResult = parseOptionalPointWkt(
      input.junctionLongitude,
      input.junctionLatitude,
      'el punto de empalme'
    );
    if (!junctionPointResult.ok) return junctionPointResult;

    const sewerDetail: SewerInstallationDetailDto = {
      systemType: input.sewerSystemType,
      pipeDiameter,
      pipeMaterial: input.pipeMaterial,
      connectionLengthMeters,
      junctionDepthMeters,
      junctionType: input.junctionType,
      hasInspectionBox: input.hasInspectionBox,
      inspectionBoxDimension: input.hasInspectionBox
        ? input.inspectionBoxDimension.trim() || null
        : null,
      boxCoverMaterial:
        input.hasInspectionBox && input.boxCoverMaterial
          ? input.boxCoverMaterial
          : null,
      intervenedSurfaceType: input.intervenedSurfaceType,
      requiresSurfaceRestoration: input.requiresSurfaceRestoration,
      geomInspectionBox: primaryPointWkt ?? null,
      geomJunctionPoint: junctionPointResult.wkt
    };

    return {
      ok: true,
      waterDetail: null,
      sewerDetail
    };
  }
};

const INSTALLATION_DETAIL_STRATEGIES: Readonly<
  Record<ReportServiceType, IInstallationFormDetailStrategy>
> = Object.freeze({
  AGUA_POTABLE: waterInstallationFormStrategy,
  ALCANTARILLADO: sewerInstallationFormStrategy
});

/**
 * Pure domain policy (SRP / OCP / DIP) that validates the installation form
 * according to `serviceType` (`AGUA_POTABLE` | `ALCANTARILLADO`) and builds
 * a strict `SubmitInstallationReportCommand` matching the backend DTO 1:1.
 */
export const buildSubmitInstallationReportCommand = (
  input: InstallationReportFormInput
): InstallationReportBuildResult => {
  if (!input.workOrderId.trim()) {
    return {
      ok: false,
      error: 'No se encontró el ID de la orden de trabajo.'
    };
  }

  if (input.result === 'FALLIDA' && !input.observations.trim()) {
    return {
      ok: false,
      error: 'Debe ingresar el motivo de la falla en las observaciones.'
    };
  }

  const primaryPointWkt = buildPointWkt(input.gpsLongitude, input.gpsLatitude);
  const strategy = INSTALLATION_DETAIL_STRATEGIES[input.serviceType];
  const detailResult = strategy.build(input, primaryPointWkt);

  if (!detailResult.ok) {
    return detailResult;
  }

  return {
    ok: true,
    command: {
      workOrderId: input.workOrderId.trim(),
      serviceType: input.serviceType,
      result: input.result,
      waterDetail: detailResult.waterDetail,
      sewerDetail: detailResult.sewerDetail,
      // Espejo legacy para compatibilidad retroactiva en AGUA_POTABLE
      meterNumber: detailResult.legacyWaterFields?.meterNumber,
      initialReading: detailResult.legacyWaterFields?.initialReading,
      securitySeal: detailResult.legacyWaterFields?.securitySeal,
      connectionDiameter: detailResult.legacyWaterFields?.connectionDiameter,
      geomMeter: detailResult.legacyWaterFields?.geomMeter,
      finalConditions: input.finalConditions.trim() || undefined,
      observations: input.observations.trim() || undefined
    }
  };
};
