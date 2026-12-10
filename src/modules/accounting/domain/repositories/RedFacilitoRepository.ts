import type {
  FacilitoDailyCollectionDetail,
  FacilitoDailyGroupedReport
} from '../models/RedFacilito';

export interface RedFacilitoRepository {
  getGroupedReportByDate(date: string): Promise<FacilitoDailyGroupedReport[]>;
  getDailyCollectionDetailByDate(
    date: string
  ): Promise<FacilitoDailyCollectionDetail[]>;
}
