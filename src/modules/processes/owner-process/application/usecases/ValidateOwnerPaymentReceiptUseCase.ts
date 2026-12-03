import type {
  ValidateOwnerPaymentReceiptRequestDto,
  ValidateOwnerPaymentReceiptResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

/**
 * ValidateOwnerPaymentReceiptUseCase — Caso de uso SRP para aprobar o rechazar
 * el comprobante de pago de una solicitud en PAGO_PENDIENTE.
 */
export class ValidateOwnerPaymentReceiptUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    requestId: string,
    dto: ValidateOwnerPaymentReceiptRequestDto,
  ): Promise<ValidateOwnerPaymentReceiptResponseDto> {
    const trimmedId = requestId.trim();
    if (!trimmedId) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    if (dto.decision === 'RECHAZADO' && !dto.observation?.trim()) {
      throw new Error(
        'Debe ingresar el motivo del rechazo del comprobante de pago.',
      );
    }
    return this.repository.validatePaymentReceipt(trimmedId, dto);
  }
}
