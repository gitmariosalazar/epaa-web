import type {
  SolicitudRepository,
  UploadSignedInspectionReportDto,
  UploadSignedInspectionReportResult
} from '../../domain/repositories/SolicitudRepository';

/**
 * APPLICATION — UploadSignedInspectionReportUseCase
 *
 * SRP: Orchestrates uploading the signed technical feasibility / solicitud PDF
 *      for Phase 9 before the verdict (approval/rejection) can be emitted.
 * DIP: Depends exclusively on the `SolicitudRepository` port.
 */
export class UploadSignedInspectionReportUseCase {
  private readonly repo: SolicitudRepository;

  constructor(repo: SolicitudRepository) {
    this.repo = repo;
  }

  execute(
    dto: UploadSignedInspectionReportDto
  ): Promise<UploadSignedInspectionReportResult> {
    return this.repo.uploadSignedInspectionReport(dto);
  }
}
