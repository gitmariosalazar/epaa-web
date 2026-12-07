import type { ProcessWorkOrderRepository } from '../../domain/repositories/process-work-order.interface.repository';
import type { SubmitInstallationReportCommand } from '../../domain/schemas/dto/commands/submit-installation-report.command';

/**
 * SubmitInstallationReportUseCase (work-orders) — Application Layer (SRP / DIP)
 *
 * Envía el informe polimórfico de instalación (AGUA_POTABLE o ALCANTARILLADO)
 * delegando la persistencia a la abstracción `ProcessWorkOrderRepository`.
 */
export class SubmitInstallationReportUseCase {
  private readonly repository: ProcessWorkOrderRepository;

  constructor(repository: ProcessWorkOrderRepository) {
    this.repository = repository;
  }

  async execute(cmd: SubmitInstallationReportCommand): Promise<void> {
    if (!cmd.workOrderId?.trim()) {
      throw new Error('El ID de la orden de trabajo es requerido.');
    }
    if (!cmd.result?.trim()) {
      throw new Error('El resultado de la instalación es requerido.');
    }
    await this.repository.submitInstallationReport(cmd);
  }
}
