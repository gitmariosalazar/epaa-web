import React from 'react';
import { ResolveIncidentModal } from '@/modules/incidents/presentation/components/ResolveIncidentModal';
import { SubmitInspectionReportModal } from '@/modules/processes/solicitudes/presentation/components/SubmitInspectionReportModal';
import { CompletionDescriptionModal } from '../components/modals/CompletionDescriptionModal';
import { SubmitInstallationReportModal } from '../components/modals/SubmitInstallationReportModal';
import type { SubmitInstallationReportCommand } from '../../domain/schemas/dto/commands/submit-installation-report.command';
import type { CompletionPreStep } from './orderCompletionStrategies';

/** Datos producidos por el paso previo (extensible por origen). */
export interface CompletionPreStepResult {
  /** Descripción obligatoria de finalización del trabajo para el backend. */
  description: string;
  /** Evidencias (Files) a adjuntar a la OT antes de cerrarla. */
  evidenceFiles?: File[];
  /** Evidencias (data URLs) a adjuntar a la OT antes de cerrarla. */
  evidenceDataUrls?: string[];
  /** Indica que el paso previo envió un informe técnico que pudo avanzar el estado de la OT. */
  afterTechnicalReport?: boolean;
}

interface CompletionPreStepHostProps {
  step: CompletionPreStep;
  onCancel: () => void;
  /** Se invoca cuando el paso previo terminó con éxito → completar la OT. */
  onConfirmed: (result: CompletionPreStepResult) => void | Promise<void>;
  /** Se invoca cuando se registró un informe sin cierre automático (ej. instalación FALLIDA). */
  onReportOnlyCompleted?: (
    message?: string,
    evidenceFiles?: File[]
  ) => void | Promise<void>;
  /** ID del técnico autenticado (requerido para informe técnico de inspección). */
  technicianId?: string;
  /** Manejador inyectado (DIP) para persistir el informe de instalación. */
  onSubmitInstallationReport?: (
    cmd: SubmitInstallationReportCommand
  ) => Promise<void>;
  isLoading?: boolean;
}

/** Renderiza la UI del paso previo según su tipo (registry por `type`). */
export const CompletionPreStepHost: React.FC<CompletionPreStepHostProps> = ({
  step,
  onCancel,
  onConfirmed,
  onReportOnlyCompleted,
  technicianId = '',
  onSubmitInstallationReport,
  isLoading = false
}) => {
  switch (step.type) {
    case 'RESOLVE_INCIDENT':
      return (
        <ResolveIncidentModal
          isOpen
          incidentId={step.incidentId}
          incidentCode={step.incidentCode}
          orderCode={step.orderCode}
          onClose={onCancel}
          onResolved={({ newImages, description }) =>
            onConfirmed({
              description:
                description ||
                'Resolución del incidente asociado y cierre de OT.',
              evidenceDataUrls: newImages
            })
          }
        />
      );

    case 'SUBMIT_INSPECTION_REPORT':
      return (
        <SubmitInspectionReportModal
          isOpen
          onClose={onCancel}
          solicitudId={step.solicitudId}
          solicitudNumero={step.orderCode}
          codigoOrden={step.orderCode}
          workOrderId={step.workOrderId}
          technicianId={technicianId}
          allowInconsistentSuccess
          enableEvidenceUpload
          submitButtonLabel="Enviar Informe y Completar OT"
          onSuccess={(payload) => {
            const observations = payload?.observations?.trim();
            const verdict = payload?.result?.trim() || 'REGISTRADO';
            void onConfirmed({
              description:
                observations ||
                `Informe técnico de inspección enviado (Dictamen: ${verdict}) y orden completada.`,
              evidenceFiles: payload?.evidenceFiles,
              afterTechnicalReport: true
            });
          }}
        />
      );

    case 'SUBMIT_INSTALLATION_REPORT':
      return (
        <SubmitInstallationReportModal
          isOpen
          onClose={onCancel}
          orderCode={step.orderCode}
          workOrderId={step.workOrderId}
          solicitudId={step.solicitudId}
          isLoading={isLoading}
          enableEvidenceUpload
          submitSuccessLabel="Enviar Informe y Completar OT"
          onSubmit={async (cmd, evidenceFiles) => {
            if (!onSubmitInstallationReport) {
              throw new Error(
                'No se configuró el manejador de envío del informe de instalación.'
              );
            }
            await onSubmitInstallationReport(cmd);
            if (cmd.result === 'EXITOSO') {
              const serviceLabel =
                cmd.serviceType === 'ALCANTARILLADO'
                  ? 'Alcantarillado'
                  : 'Agua Potable';
              const description =
                cmd.observations?.trim() ||
                cmd.finalConditions?.trim() ||
                `Informe técnico de instalación (${serviceLabel}) registrado como EXITOSO y orden completada.`;
              await onConfirmed({
                description,
                evidenceFiles,
                afterTechnicalReport: true
              });
            } else {
              await onReportOnlyCompleted?.(
                'Informe de instalación registrado como FALLIDA. La orden requiere revisión técnica adicional y no fue cerrada.',
                evidenceFiles
              );
            }
          }}
        />
      );

    case 'COMPLETION_DESCRIPTION':
      return (
        <CompletionDescriptionModal
          isOpen
          orderCode={step.orderCode}
          onClose={onCancel}
          isLoading={isLoading}
          onSubmit={({ description, files }) =>
            onConfirmed({
              description,
              evidenceFiles: files
            })
          }
        />
      );

    case 'NONE':
    case 'BLOCKED':
    default:
      return null;
  }
};
