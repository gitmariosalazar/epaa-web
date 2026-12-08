import type {
  TankConnectionDetail,
  TankMonthlySummary
} from '../models/TankAnalytics';

export interface TankMonthlyAggregatedTotals {
  readonly totalConsumptionM3: number;
  readonly totalBilledMonth: number;
  readonly totalCollectedMonth: number;
  readonly totalOverdueBalance: number;
  readonly totalPaidBills: number;
  readonly totalOverdueBills: number;
  readonly collectionEfficiencyPct: number;
}

export interface TankConnectionsAggregatedTotals {
  readonly totalConnections: number;
  readonly connectionsInOverdue: number;
  readonly totalOverdueBills: number;
  readonly totalWaterCapitalDebt: number;
  readonly totalSurchargesInterestDebt: number;
  readonly totalOverdueDebt: number;
  readonly totalAccumulatedM3: number;
}

export class TankAnalyticsSummaryCalculator {
  static aggregateMonthlySummary(
    rows: readonly TankMonthlySummary[]
  ): TankMonthlyAggregatedTotals {
    let totalConsumptionM3 = 0;
    let totalBilledMonth = 0;
    let totalCollectedMonth = 0;
    let totalOverdueBalance = 0;
    let totalPaidBills = 0;
    let totalOverdueBills = 0;

    for (const row of rows) {
      totalConsumptionM3 += row.totalConsumptionM3;
      totalBilledMonth += row.totalBilledMonth;
      totalCollectedMonth += row.collectedAmountMonth;
      totalOverdueBalance += row.overdueBalanceMonth;
      totalPaidBills += row.paidBills;
      totalOverdueBills += row.overduePendingBills;
    }

    const collectionEfficiencyPct =
      totalBilledMonth > 0
        ? Math.round((totalCollectedMonth / totalBilledMonth) * 10000) / 100
        : 0;

    return {
      totalConsumptionM3,
      totalBilledMonth,
      totalCollectedMonth,
      totalOverdueBalance,
      totalPaidBills,
      totalOverdueBills,
      collectionEfficiencyPct
    };
  }

  static aggregateConnectionsDetail(
    rows: readonly TankConnectionDetail[]
  ): TankConnectionsAggregatedTotals {
    let connectionsInOverdue = 0;
    let totalOverdueBills = 0;
    let totalWaterCapitalDebt = 0;
    let totalSurchargesInterestDebt = 0;
    let totalOverdueDebt = 0;
    let totalAccumulatedM3 = 0;

    for (const row of rows) {
      if (row.overdueBillsCount > 0 || row.totalOverdueDebt > 0) {
        connectionsInOverdue += 1;
      }
      totalOverdueBills += row.overdueBillsCount;
      totalWaterCapitalDebt += row.overdueWaterCapitalDebt;
      totalSurchargesInterestDebt += row.overdueSurchargesAndInterestDebt;
      totalOverdueDebt += row.totalOverdueDebt;
      totalAccumulatedM3 += row.accumulatedConsumptionM3;
    }

    return {
      totalConnections: rows.length,
      connectionsInOverdue,
      totalOverdueBills,
      totalWaterCapitalDebt,
      totalSurchargesInterestDebt,
      totalOverdueDebt,
      totalAccumulatedM3
    };
  }
}
