export interface TankMonthlySummaryApiDto {
  readonly consumptionMonth?: string | null;
  readonly connectionsRead?: number | string | null;
  readonly totalConsumptionM3?: number | string | null;
  readonly averageConsumptionM3?: number | string | null;
  readonly maxConsumptionM3?: number | string | null;
  readonly zeroConsumptionReadings?: number | string | null;
  readonly totalBilledWater?: number | string | null;
  readonly totalBilledThirdParties?: number | string | null;
  readonly surchargesGenerated?: number | string | null;
  readonly totalBilledInterest?: number | string | null;
  readonly totalBilledMonth?: number | string | null;
  readonly collectedAmountMonth?: number | string | null;
  readonly paidBills?: number | string | null;
  readonly overduePendingBills?: number | string | null;
  readonly overdueBalanceMonth?: number | string | null;
}

export interface TankConnectionDetailApiDto {
  readonly handle?: string | null;
  readonly sectorName?: string | null;
  readonly connectionId?: string | null;
  readonly ownerIdCard?: string | null;
  readonly ownerName?: string | null;
  readonly lastPreviousReading?: number | string | null;
  readonly lastCurrentReading?: number | string | null;
  readonly lastConsumptionM3?: number | string | null;
  readonly lastNovelty?: string | null;
  readonly monthlyAverageM3?: number | string | null;
  readonly deviationVsAverageM3?: number | string | null;
  readonly accumulatedConsumptionM3?: number | string | null;
  readonly monthsRead?: number | string | null;
  readonly noveltiesCount?: number | string | null;
  readonly overdueBillsCount?: number | string | null;
  readonly oldestOverdueInvoiceDate?: string | null;
  readonly overdueWaterCapitalDebt?: number | string | null;
  readonly overdueSurchargesAndInterestDebt?: number | string | null;
  readonly totalOverdueDebt?: number | string | null;
}
