import type { FacilitoDailyGroupedReport } from '../../../domain/models/RedFacilito';
import type { RedFacilitoRepository } from '../../../domain/repositories/RedFacilitoRepository';

export class GetFacilitoGroupedReportByDateUseCase {
  private readonly redFacilitoRepository: RedFacilitoRepository;

  constructor(redFacilitoRepository: RedFacilitoRepository) {
    this.redFacilitoRepository = redFacilitoRepository;
  }

  execute(date: string): Promise<FacilitoDailyGroupedReport[]> {
    return this.redFacilitoRepository.getGroupedReportByDate(date);
  }
}
