export type ReportServiceType = 'AGUA_POTABLE' | 'ALCANTARILLADO';

export type RoadSurfaceType =
  | 'TIERRA'
  | 'ADOQUIN'
  | 'ASFALTO'
  | 'HORMIGON'
  | 'VEREDA';

export type WaterMainMaterial =
  | 'PVC'
  | 'HIERRO_DUCTIL'
  | 'ASBESTO_CEMENTO'
  | 'POLIETILENO'
  | 'OTRO';

export type SewerSystemType = 'SANITARIO' | 'PLUVIAL' | 'COMBINADO';

export type SewerCollectorMaterial =
  | 'HORMIGON'
  | 'PVC'
  | 'POLIETILENO'
  | 'OTRO';

export type MeterLocation =
  | 'ACERA'
  | 'NICHO_FACHADA'
  | 'INTERIOR'
  | 'CAJA_VEREDA';

export type PipeMaterial = 'PVC' | 'HORMIGON' | 'POLIETILENO' | 'OTRO';

export type JunctionType =
  | 'SILLETA'
  | 'YEE_DIRECTA'
  | 'POZO_REVISION'
  | 'CAJA_EXISTENTE';

export type BoxCoverMaterial = 'HORMIGON' | 'HIERRO_DUCTIL' | 'POLIMERO';

export const REPORT_SERVICE_TYPES: readonly ReportServiceType[] = [
  'AGUA_POTABLE',
  'ALCANTARILLADO'
];

export const ROAD_SURFACE_TYPES: readonly RoadSurfaceType[] = [
  'TIERRA',
  'ADOQUIN',
  'ASFALTO',
  'HORMIGON',
  'VEREDA'
];

export const WATER_MAIN_MATERIALS: readonly WaterMainMaterial[] = [
  'PVC',
  'HIERRO_DUCTIL',
  'ASBESTO_CEMENTO',
  'POLIETILENO',
  'OTRO'
];

export const SEWER_SYSTEM_TYPES: readonly SewerSystemType[] = [
  'SANITARIO',
  'PLUVIAL',
  'COMBINADO'
];

export const SEWER_COLLECTOR_MATERIALS: readonly SewerCollectorMaterial[] = [
  'HORMIGON',
  'PVC',
  'POLIETILENO',
  'OTRO'
];

export const METER_LOCATIONS: readonly MeterLocation[] = [
  'ACERA',
  'NICHO_FACHADA',
  'INTERIOR',
  'CAJA_VEREDA'
];

export const PIPE_MATERIALS: readonly PipeMaterial[] = [
  'PVC',
  'HORMIGON',
  'POLIETILENO',
  'OTRO'
];

export const JUNCTION_TYPES: readonly JunctionType[] = [
  'SILLETA',
  'YEE_DIRECTA',
  'POZO_REVISION',
  'CAJA_EXISTENTE'
];

export const BOX_COVER_MATERIALS: readonly BoxCoverMaterial[] = [
  'HORMIGON',
  'HIERRO_DUCTIL',
  'POLIMERO'
];

export const REPORT_SERVICE_TYPE_LABELS: Readonly<
  Record<ReportServiceType, string>
> = Object.freeze({
  AGUA_POTABLE: 'Agua Potable',
  ALCANTARILLADO: 'Alcantarillado'
});

export const ROAD_SURFACE_TYPE_LABELS: Readonly<
  Record<RoadSurfaceType, string>
> = Object.freeze({
  TIERRA: 'Tierra',
  ADOQUIN: 'Adoquín',
  ASFALTO: 'Asfalto',
  HORMIGON: 'Hormigón',
  VEREDA: 'Vereda'
});

export const WATER_MAIN_MATERIAL_LABELS: Readonly<
  Record<WaterMainMaterial, string>
> = Object.freeze({
  PVC: 'PVC',
  HIERRO_DUCTIL: 'Hierro Dúctil',
  ASBESTO_CEMENTO: 'Asbesto Cemento',
  POLIETILENO: 'Polietileno',
  OTRO: 'Otro'
});

export const SEWER_SYSTEM_TYPE_LABELS: Readonly<
  Record<SewerSystemType, string>
> = Object.freeze({
  SANITARIO: 'Sanitario',
  PLUVIAL: 'Pluvial',
  COMBINADO: 'Combinado'
});

export const SEWER_COLLECTOR_MATERIAL_LABELS: Readonly<
  Record<SewerCollectorMaterial, string>
> = Object.freeze({
  HORMIGON: 'Hormigón',
  PVC: 'PVC',
  POLIETILENO: 'Polietileno',
  OTRO: 'Otro'
});

export const METER_LOCATION_LABELS: Readonly<Record<MeterLocation, string>> =
  Object.freeze({
    ACERA: 'Acera',
    NICHO_FACHADA: 'Nicho en Fachada',
    INTERIOR: 'Interior',
    CAJA_VEREDA: 'Caja en Vereda'
  });

export const PIPE_MATERIAL_LABELS: Readonly<Record<PipeMaterial, string>> =
  Object.freeze({
    PVC: 'PVC',
    HORMIGON: 'Hormigón',
    POLIETILENO: 'Polietileno',
    OTRO: 'Otro'
  });

export const JUNCTION_TYPE_LABELS: Readonly<Record<JunctionType, string>> =
  Object.freeze({
    SILLETA: 'Silleta',
    YEE_DIRECTA: 'Yee Directa',
    POZO_REVISION: 'Pozo de Revisión',
    CAJA_EXISTENTE: 'Caja Existente'
  });

export const BOX_COVER_MATERIAL_LABELS: Readonly<
  Record<BoxCoverMaterial, string>
> = Object.freeze({
  HORMIGON: 'Hormigón',
  HIERRO_DUCTIL: 'Hierro Dúctil',
  POLIMERO: 'Polímero'
});

export const isReportServiceType = (
  value: string
): value is ReportServiceType =>
  REPORT_SERVICE_TYPES.includes(value as ReportServiceType);

export const isRoadSurfaceType = (value: string): value is RoadSurfaceType =>
  ROAD_SURFACE_TYPES.includes(value as RoadSurfaceType);

export const isWaterMainMaterial = (
  value: string
): value is WaterMainMaterial =>
  WATER_MAIN_MATERIALS.includes(value as WaterMainMaterial);

export const isSewerSystemType = (value: string): value is SewerSystemType =>
  SEWER_SYSTEM_TYPES.includes(value as SewerSystemType);

export const isSewerCollectorMaterial = (
  value: string
): value is SewerCollectorMaterial =>
  SEWER_COLLECTOR_MATERIALS.includes(value as SewerCollectorMaterial);

/**
 * Normalizes any raw service/connection type string (e.g. from `solicitud.tipoAcometida`)
 * into a strict `ReportServiceType` or `null` when unrecognized.
 */
export const normalizeReportServiceType = (
  raw?: string | null
): ReportServiceType | null => {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')
    .toUpperCase();

  if (cleaned === 'AGUA_POTABLE' || cleaned === 'AGUA') {
    return 'AGUA_POTABLE';
  }
  if (cleaned === 'ALCANTARILLADO') {
    return 'ALCANTARILLADO';
  }
  return null;
};
