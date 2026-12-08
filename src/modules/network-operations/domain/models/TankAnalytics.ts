export interface TankAnalyticsFilter {
  readonly year: number;
  readonly tankCode: string;
  readonly excludeDecember?: boolean;
}

export interface TankMonthlySummary {
  readonly consumptionMonth: string;
  readonly connectionsRead: number;
  readonly totalConsumptionM3: number;
  readonly averageConsumptionM3: number;
  readonly maxConsumptionM3: number;
  readonly zeroConsumptionReadings: number;
  readonly totalBilledWater: number;
  readonly totalBilledThirdParties: number;
  readonly surchargesGenerated: number;
  readonly totalBilledInterest: number;
  readonly totalBilledMonth: number;
  readonly collectedAmountMonth: number;
  readonly paidBills: number;
  readonly overduePendingBills: number;
  readonly overdueBalanceMonth: number;
}

export interface TankConnectionDetail {
  readonly handle: string | null;
  readonly sectorName: string | null;
  readonly connectionId: string;
  readonly ownerIdCard: string | null;
  readonly ownerName: string | null;
  readonly lastPreviousReading: number | null;
  readonly lastCurrentReading: number | null;
  readonly lastConsumptionM3: number;
  readonly lastNovelty: string | null;
  readonly monthlyAverageM3: number;
  readonly deviationVsAverageM3: number;
  readonly accumulatedConsumptionM3: number;
  readonly monthsRead: number;
  readonly noveltiesCount: number;
  readonly overdueBillsCount: number;
  readonly oldestOverdueInvoiceDate: string | null;
  readonly overdueWaterCapitalDebt: number;
  readonly overdueSurchargesAndInterestDebt: number;
  readonly totalOverdueDebt: number;
}
