import type { FacilitoDailyCollectionDetail } from '../../../domain/models/RedFacilito';
import type { RedFacilitoRepository } from '../../../domain/repositories/RedFacilitoRepository';

export class GetFacilitoDailyCollectionDetailByDateUseCase {
  private readonly redFacilitoRepository: RedFacilitoRepository;

  constructor(redFacilitoRepository: RedFacilitoRepository) {
    this.redFacilitoRepository = redFacilitoRepository;
  }

  execute(date: string): Promise<FacilitoDailyCollectionDetail[]> {
    return this.redFacilitoRepository.getDailyCollectionDetailByDate(date);
  }
}
