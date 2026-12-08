import { useState, useCallback, useMemo } from 'react';
import type { IncidentDetailRowResponse } from '../../domain/schemas/dtos/response/view_incident.response';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { FileRepositoryImpl } from '@/shared/files';
import { ProcessWorkOrderRepositoryImpl } from '@/modules/work-orders/infrastructure/repositories/ProcessWorkOrderRepositoryImpl';
import { CreateWorkOrderFromIncidentWithEvidenceUseCase } from '@/modules/work-orders/application/usecases/CreateWorkOrderFromIncidentWithEvidenceUseCase';

/**
 * Hook de presentación compartido para generar una OT a partir de un incidente
 * y transferir sus fotos de reporte como evidencias `REPORTE_INICIAL`.
 *
 * Clean Architecture:
 * - SRP: Centraliza la orquestación de creación + feedback UI (reutilizable en
 *   `AddWorkOrderModal` y `AddWorkOrderReadingReportModal`).
 * - DIP: Instancia repositorios en la frontera de presentación y delega la lógica
 *   de negocio a `CreateWorkOrderFromIncidentWithEvidenceUseCase`.
 */
export function useCreateIncidentWorkOrder(onSuccess: () => void) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth();

  const useCase = useMemo(
    () =>
      new CreateWorkOrderFromIncidentWithEvidenceUseCase(
        new ProcessWorkOrderRepositoryImpl(),
        new FileRepositoryImpl()
      ),
    []
  );

  const createWorkOrder = useCallback(
    async (incident: IncidentDetailRowResponse, technicianId: string) => {
      setIsSubmitting(true);
      try {
        const incidentPhotoPaths = (incident.photosReport ?? [])
          .map((photo) => photo.filePath)
          .filter(Boolean);

        const result = await useCase.execute({
          incidentCode: incident.incidentCode,
          userIdAssignee: technicianId || null,
          createdByUserId: user?.userId ?? '',
          incidentPhotoPaths
        });

        if (result.attachedCount > 0 && result.evidenceUploaded) {
          MessageToastCustom(
            'success',
            'OT Creada',
            `Se creó la OT para el incidente ${incident.incidentCode} con ${result.attachedCount} foto(s) adjunta(s).`
          );
        } else {
          MessageToastCustom(
            'success',
            'OT Creada',
            `Se creó la OT para el incidente ${incident.incidentCode}.`
          );

          if (!result.evidenceUploaded && result.evidenceError) {
            MessageToastCustom(
              'warning',
              'Evidencias del Incidente',
              result.attachedCount > 0
                ? `Se adjuntaron ${result.attachedCount} foto(s), pero ${result.evidenceError}`
                : result.evidenceError
            );
          }
        }

        onSuccess();
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : 'No se pudo generar la orden de trabajo';
        MessageToastCustom('error', 'Error', message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [onSuccess, useCase, user?.userId]
  );

  return { createWorkOrder, isSubmitting };
}
