import { useState, useCallback } from 'react';
import { RejectContractSignatureUseCase } from '../../application/usecases/RejectContractSignatureUseCase';
import { SignContractUseCase } from '../../application/usecases/SignContractUseCase';
import { SIGNED_CONTRACT_DOCUMENT_TYPE_CODE } from '../../domain/constants/ContractSigningConfig';
import type { ContractSignatureStatus } from '../../domain/repositories/SolicitudRepository';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

export interface SignContractViewModelDependencies {
  readonly signContractUseCase?: SignContractUseCase;
  readonly rejectContractSignatureUseCase?: RejectContractSignatureUseCase;
}

export interface UseSignContractViewModelProps {
  readonly contractId: string;
  readonly solicitudId?: string;
  readonly userId: string;
  readonly initialSignatureStatus?: ContractSignatureStatus;
  readonly existingWaterSignedUrl?: string | null;
  readonly existingSewerSignedUrl?: string | null;
  readonly existingSignedUrl?: string | null;
  readonly onSuccess: () => void;
  readonly onClose: () => void;
  readonly dependencies?: SignContractViewModelDependencies;
}

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.trim()
  ) {
    return error.message;
  }
  return fallback;
};

/**
 * useSignContractViewModel — Presentation ViewModel (MVVM + SRP + DIP)
 *
 * Manages contract signature state for BOTH official contracts
 * (`Contrato de Agua Potable EPAA-AA-FCO-07` & `Contrato de Canalización EPAA-AA-FCO-08`),
 * validation feedback, signature observation/return to client, and execution
 * of `SignContractUseCase` / `RejectContractSignatureUseCase`. Zero `any`.
 */
export const useSignContractViewModel = ({
  contractId,
  solicitudId,
  userId,
  initialSignatureStatus = 'COMPLETO',
  existingWaterSignedUrl,
  existingSewerSignedUrl,
  existingSignedUrl,
  onSuccess,
  onClose,
  dependencies
}: UseSignContractViewModelProps) => {
  const [resolvedUseCases] = useState(() => {
    const repo =
      dependencies?.signContractUseCase &&
      dependencies?.rejectContractSignatureUseCase
        ? null
        : new SolicitudRepositoryImpl();
    return {
      signContractUseCase:
        dependencies?.signContractUseCase ??
        new SignContractUseCase(repo ?? new SolicitudRepositoryImpl()),
      rejectContractSignatureUseCase:
        dependencies?.rejectContractSignatureUseCase ??
        new RejectContractSignatureUseCase(repo ?? new SolicitudRepositoryImpl())
    };
  });

  const [signatureStatus, setSignatureStatus] =
    useState<ContractSignatureStatus>(initialSignatureStatus);
  const [waterSignedFile, setWaterSignedFile] = useState<File | null>(null);
  const [sewerSignedFile, setSewerSignedFile] = useState<File | null>(null);
  const [waterFileError, setWaterFileError] = useState<string | null>(null);
  const [sewerFileError, setSewerFileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // ── Hybrid signature observation state ──
  const [showObservationPanel, setShowObservationPanel] = useState(false);
  const [observationReason, setObservationReason] = useState('');
  const [isObserving, setIsObserving] = useState(false);

  const isBusy = loading || isObserving;

  const handleSelectWaterFile = useCallback((file: File) => {
    setWaterSignedFile(file);
    setWaterFileError(null);
  }, []);

  const handleRemoveWaterFile = useCallback(() => {
    setWaterSignedFile(null);
    setWaterFileError(null);
  }, []);

  const handleWaterValidationError = useCallback((message: string) => {
    setWaterFileError(message);
    MessageToastCustom('error', 'Archivo inválido', message);
  }, []);

  const handleSelectSewerFile = useCallback((file: File) => {
    setSewerSignedFile(file);
    setSewerFileError(null);
  }, []);

  const handleRemoveSewerFile = useCallback(() => {
    setSewerSignedFile(null);
    setSewerFileError(null);
  }, []);

  const handleSewerValidationError = useCallback((message: string) => {
    setSewerFileError(message);
    MessageToastCustom('error', 'Archivo inválido', message);
  }, []);

  const handleClose = useCallback(() => {
    if (isBusy) return;
    setSignatureStatus(initialSignatureStatus);
    setWaterSignedFile(null);
    setSewerSignedFile(null);
    setWaterFileError(null);
    setSewerFileError(null);
    setShowObservationPanel(false);
    setObservationReason('');
    onClose();
  }, [initialSignatureStatus, isBusy, onClose]);

  const hasExistingSignedDocuments = Boolean(
    existingWaterSignedUrl?.trim() ||
      existingSewerSignedUrl?.trim() ||
      existingSignedUrl?.trim()
  );

  const canSubmit = Boolean(
    waterSignedFile || sewerSignedFile || hasExistingSignedDocuments
  );

  const handleObserveSignature = useCallback(async () => {
    const trimmed = observationReason.trim();
    if (trimmed.length < 5) {
      MessageToastCustom(
        'error',
        'Motivo requerido',
        'Ingrese el detalle de la observación (mínimo 5 caracteres) para notificar al cliente.'
      );
      return;
    }

    setIsObserving(true);
    try {
      await resolvedUseCases.rejectContractSignatureUseCase.execute({
        contractId,
        reason: trimmed,
        reviewerId: userId
      });

      MessageToastCustom(
        'warning',
        'Firma Observada',
        'Se devolvió la firma al cliente con la observación registrada para que vuelva a cargar los PDFs.'
      );
      setShowObservationPanel(false);
      setObservationReason('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        'Error al observar firma',
        getErrorMessage(err, 'No se pudo registrar la observación de la firma.')
      );
    } finally {
      setIsObserving(false);
    }
  }, [
    contractId,
    observationReason,
    onClose,
    onSuccess,
    resolvedUseCases,
    userId
  ]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!contractId) {
        MessageToastCustom(
          'error',
          'Error',
          'No se encontró el ID del contrato. Recargue la página.'
        );
        return;
      }

      if (!waterSignedFile && !sewerSignedFile && !hasExistingSignedDocuments) {
        const message =
          'Debe adjuntar al menos un contrato firmado (Agua Potable y/o Canalización) para continuar.';
        setWaterFileError(message);
        MessageToastCustom('error', 'Archivo requerido', message);
        return;
      }

      setLoading(true);
      try {
        await resolvedUseCases.signContractUseCase.execute({
          contractId,
          signatureStatus,
          waterSignedFile,
          sewerSignedFile,
          waterSignedContractUrl: existingWaterSignedUrl?.trim() || undefined,
          sewerSignedContractUrl: existingSewerSignedUrl?.trim() || undefined,
          signedContractUrl: existingSignedUrl?.trim() || undefined,
          solicitudId,
          documentTypeCode: SIGNED_CONTRACT_DOCUMENT_TYPE_CODE,
          userId
        });

        MessageToastCustom(
          'success',
          signatureStatus === 'COMPLETO' ||
            signatureStatus === 'FIRMADO_EPAA'
            ? '¡Firma de Contratos Registrada!'
            : 'Firma Registrada',
          signatureStatus === 'COMPLETO' ||
            (signatureStatus === 'FIRMADO_EPAA' && hasExistingSignedDocuments)
            ? 'Los contratos quedaron formalizados por ambas partes. La solicitud avanza a instalación.'
            : 'Los documentos y la firma fueron registrados correctamente.'
        );
        onSuccess();
        setSignatureStatus(initialSignatureStatus);
        setWaterSignedFile(null);
        setSewerSignedFile(null);
        setWaterFileError(null);
        setSewerFileError(null);
        setShowObservationPanel(false);
        setObservationReason('');
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'No se pudo registrar la firma del contrato.')
        );
      } finally {
        setLoading(false);
      }
    },
    [
      contractId,
      existingSewerSignedUrl,
      existingSignedUrl,
      existingWaterSignedUrl,
      hasExistingSignedDocuments,
      initialSignatureStatus,
      onClose,
      onSuccess,
      resolvedUseCases,
      sewerSignedFile,
      signatureStatus,
      solicitudId,
      userId,
      waterSignedFile
    ]
  );

  return {
    state: {
      signatureStatus,
      waterSignedFile,
      sewerSignedFile,
      waterFileError,
      sewerFileError,
      hasExistingSignedDocuments,
      canSubmit,
      loading,
      showObservationPanel,
      observationReason,
      isObserving,
      isBusy
    },
    setters: {
      setSignatureStatus,
      setShowObservationPanel,
      setObservationReason
    },
    handlers: {
      handleSelectWaterFile,
      handleRemoveWaterFile,
      handleWaterValidationError,
      handleSelectSewerFile,
      handleRemoveSewerFile,
      handleSewerValidationError,
      handleObserveSignature,
      handleClose,
      handleSubmit
    }
  };
};
