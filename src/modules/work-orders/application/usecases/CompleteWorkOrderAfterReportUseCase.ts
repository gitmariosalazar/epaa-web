import type { ProcessWorkOrderRepository } from '../../domain/repositories/process-work-order.interface.repository';
import type { OrdenTrabajoDetalle } from '../../domain/schemas/dto/response/work-orders.get.response';
import type { WorkOrderAutomationPolicy } from '../../domain/automation/WorkOrderAutomationPolicy';
import { WorkOrderOriginPolicy } from '../../domain/policies/WorkOrderOriginPolicy';
import { CompleteWorkOrderFlowUseCase } from './CompleteWorkOrderFlowUseCase';

export interface CompleteWorkOrderAfterReportParams {
  readonly order: OrdenTrabajoDetalle;
  readonly finalizationDescription: string;
  readonly userId: string;
  readonly policy: WorkOrderAutomationPolicy;
}

export interface CompleteWorkOrderAfterReportResult {
  readonly alreadyCompleted: boolean;
  readonly finalOrder: OrdenTrabajoDetalle | null;
}

/**
 * CompleteWorkOrderAfterReportUseCase — Application Layer (SRP / OCP / DIP)
 *
 * Orquesta el cierre automático e idempotente de una Orden de Trabajo
 * inmediatamente después de haberse enviado con éxito su informe técnico
 * (inspección o instalación de origen SOLICITUD).
 *
 * Reconsulta el estado fresco de la OT antes de cerrar para evitar
 * transiciones duplicadas si el backend ya avanzó a `*_EJECUTADA` o
 * `*_COMPLETADA` al registrar el informe.
 */
export class CompleteWorkOrderAfterReportUseCase {
  private readonly repository: ProcessWorkOrderRepository;
  private readonly completeFlowUseCase: CompleteWorkOrderFlowUseCase;

  constructor(repository: ProcessWorkOrderRepository) {
    this.repository = repository;
    this.completeFlowUseCase = new CompleteWorkOrderFlowUseCase(repository);
  }

  async execute({
    order,
    finalizationDescription,
    userId,
    policy
  }: CompleteWorkOrderAfterReportParams): Promise<CompleteWorkOrderAfterReportResult> {
    const refreshedOrder =
      (await this.repository.getOrdenTrabajoDetalleByNumeroOrden(
        order.codigoOrden
      )) ?? order;

    if (WorkOrderOriginPolicy.isAlreadyCompleted(refreshedOrder.estado)) {
      return {
        alreadyCompleted: true,
        finalOrder: refreshedOrder
      };
    }

    await this.completeFlowUseCase.execute({
      order: refreshedOrder,
      finalizationDescription,
      userId,
      policy
    });

    const finalOrder =
      await this.repository.getOrdenTrabajoDetalleByNumeroOrden(
        order.codigoOrden
      );

    return {
      alreadyCompleted: false,
      finalOrder
    };
  }
}
