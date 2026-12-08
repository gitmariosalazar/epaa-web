import type {
  TankConnectionDetail,
  TankMonthlySummary
} from '../../domain/models/TankAnalytics';
import type {
  TankConnectionDetailApiDto,
  TankMonthlySummaryApiDto
} from '../dto/TankAnalyticsApiDto';

type RawNumericValue = number | string | null | undefined;
type RawStringValue = string | null | undefined;

function toRequiredNumber(value: RawNumericValue, fallback = 0): number {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') return Number.isNaN(value) ? fallback : value;
  const parsed = Number.parseFloat(value.trim());
  return Number.isNaN(parsed) ? fallback : parsed;
}

function toNullableNumber(value: RawNumericValue): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isNaN(value) ? null : value;
  const trimmed = value.trim();
  if (trimmed === '') return null;
  const parsed = Number.parseFloat(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

function toRequiredString(value: RawStringValue, fallback = ''): string {
  if (value === null || value === undefined) return fallback;
  return value.trim();
}

function toNullableString(value: RawStringValue): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export class TankAnalyticsMapper {
  static toMonthlySummary(dto: TankMonthlySummaryApiDto): TankMonthlySummary {
    return {
      consumptionMonth: toRequiredString(dto.consumptionMonth),
      connectionsRead: toRequiredNumber(dto.connectionsRead),
      totalConsumptionM3: toRequiredNumber(dto.totalConsumptionM3),
      averageConsumptionM3: toRequiredNumber(dto.averageConsumptionM3),
      maxConsumptionM3: toRequiredNumber(dto.maxConsumptionM3),
      zeroConsumptionReadings: toRequiredNumber(dto.zeroConsumptionReadings),
      totalBilledWater: toRequiredNumber(dto.totalBilledWater),
      totalBilledThirdParties: toRequiredNumber(dto.totalBilledThirdParties),
      surchargesGenerated: toRequiredNumber(dto.surchargesGenerated),
      totalBilledInterest: toRequiredNumber(dto.totalBilledInterest),
      totalBilledMonth: toRequiredNumber(dto.totalBilledMonth),
      collectedAmountMonth: toRequiredNumber(dto.collectedAmountMonth),
      paidBills: toRequiredNumber(dto.paidBills),
      overduePendingBills: toRequiredNumber(dto.overduePendingBills),
      overdueBalanceMonth: toRequiredNumber(dto.overdueBalanceMonth)
    };
  }

  static toMonthlySummaryList(
    dtos: readonly TankMonthlySummaryApiDto[]
  ): TankMonthlySummary[] {
    return dtos.map((dto) => TankAnalyticsMapper.toMonthlySummary(dto));
  }

  static toConnectionDetail(
    dto: TankConnectionDetailApiDto
  ): TankConnectionDetail {
    return {
      handle: toNullableString(dto.handle),
      sectorName: toNullableString(dto.sectorName),
      connectionId: toRequiredString(dto.connectionId),
      ownerIdCard: toNullableString(dto.ownerIdCard),
      ownerName: toNullableString(dto.ownerName),
      lastPreviousReading: toNullableNumber(dto.lastPreviousReading),
      lastCurrentReading: toNullableNumber(dto.lastCurrentReading),
      lastConsumptionM3: toRequiredNumber(dto.lastConsumptionM3),
      lastNovelty: toNullableString(dto.lastNovelty),
      monthlyAverageM3: toRequiredNumber(dto.monthlyAverageM3),
      deviationVsAverageM3: toRequiredNumber(dto.deviationVsAverageM3),
      accumulatedConsumptionM3: toRequiredNumber(dto.accumulatedConsumptionM3),
      monthsRead: toRequiredNumber(dto.monthsRead),
      noveltiesCount: toRequiredNumber(dto.noveltiesCount),
      overdueBillsCount: toRequiredNumber(dto.overdueBillsCount),
      oldestOverdueInvoiceDate: toNullableString(dto.oldestOverdueInvoiceDate),
      overdueWaterCapitalDebt: toRequiredNumber(dto.overdueWaterCapitalDebt),
      overdueSurchargesAndInterestDebt: toRequiredNumber(
        dto.overdueSurchargesAndInterestDebt
      ),
      totalOverdueDebt: toRequiredNumber(dto.totalOverdueDebt)
    };
  }

  static toConnectionDetailList(
    dtos: readonly TankConnectionDetailApiDto[]
  ): TankConnectionDetail[] {
    return dtos.map((dto) => TankAnalyticsMapper.toConnectionDetail(dto));
  }
}
