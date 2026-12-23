import type {
  RejectContractSignatureDto,
  SolicitudRepository
} from '../../domain/repositories/SolicitudRepository';

/**
 * Use Case — Fase 11 (Híbrido): Observar y devolver firma de contrato al cliente.
 *
 * SRP: Valida las precondiciones de negocio y delega la persistencia al puerto
 *      `SolicitudRepository` (DIP). Zero `any`.
 */
export class RejectContractSignatureUseCase {
  private readonly repository: SolicitudRepository;

  constructor(repository: SolicitudRepository) {
    this.repository = repository;
  }

  async execute(dto: RejectContractSignatureDto): Promise<void> {
    if (!dto.contractId?.trim()) {
      throw new Error('El ID del contrato es requerido.');
    }
    const trimmedReason = dto.reason?.trim() ?? '';
    if (trimmedReason.length < 5) {
      throw new Error(
        'Ingrese un motivo claro de observación (mínimo 5 caracteres).'
      );
    }
    if (!dto.reviewerId?.trim()) {
      throw new Error('El ID del usuario revisor es requerido.');
    }

    await this.repository.rejectContractSignature({
      contractId: dto.contractId.trim(),
      reason: trimmedReason,
      reviewerId: dto.reviewerId.trim()
    });
  }
}
