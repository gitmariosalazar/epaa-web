import type {
  RequestDetailByClientResponse,
  SolicitudOrdenTrabajoResponse,
  TrackingSolicitudResponse
} from '../../domain/models/Solicitud';
import type { SolicitudRepository } from '../../domain/repositories/SolicitudRepository';

export type SolicitudDetailQueryPort = Pick<
  SolicitudRepository,
  | 'getRequestDetailByRequestIdOrNumber'
  | 'getTrackingBySolicitudId'
  | 'getOrdenesTrabajoBysSolicitudId'
>;

export interface SolicitudDetailAggregate {
  solicitud: RequestDetailByClientResponse | null;
  tracking: TrackingSolicitudResponse | null;
  workOrders: SolicitudOrdenTrabajoResponse[];
}

/**
 * Caso de uso de consulta agregada para la vista de detalle de solicitud.
 *
 * SRP: Orquesta la carga paralela de expediente, tracking y órdenes de trabajo.
 * DIP/ISP: Depende únicamente de los métodos de lectura requeridos (SolicitudDetailQueryPort).
 */
export class GetSolicitudDetailAggregateUseCase {
  private readonly queryRepository: SolicitudDetailQueryPort;

  constructor(queryRepository: SolicitudDetailQueryPort) {
    this.queryRepository = queryRepository;
  }

  async execute(requestNumberOrId: string): Promise<SolicitudDetailAggregate> {
    if (!requestNumberOrId) {
      throw new Error('El número o ID de la solicitud es requerido');
    }

    const [solicitud, tracking, workOrders] = await Promise.all([
      this.queryRepository.getRequestDetailByRequestIdOrNumber(
        requestNumberOrId
      ),
      this.queryRepository.getTrackingBySolicitudId(requestNumberOrId),
      this.queryRepository.getOrdenesTrabajoBysSolicitudId(requestNumberOrId)
    ]);

    return {
      solicitud,
      tracking,
      workOrders
    };
  }
}
