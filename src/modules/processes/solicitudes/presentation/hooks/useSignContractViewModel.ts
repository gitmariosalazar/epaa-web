import { useState, useCallback } from 'react';
import { SignContractUseCase } from '../../application/usecases/SignContractUseCase';
import { SIGNED_CONTRACT_DOCUMENT_TYPE_CODE } from '../../domain/constants/ContractSigningConfig';
import type { ContractSignatureStatus } from '../../domain/repositories/SolicitudRepository';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

export interface SignContractViewModelDependencies {
  readonly signContractUseCase?: SignContractUseCase;
}

export interface UseSignContractViewModelProps {
  readonly contractId: string;
  readonly solicitudId?: string;
  readonly userId: string;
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
 * Manages contract signature state, physical signed contract file selection,
 * validation feedback, and execution of `SignContractUseCase`. Zero `any`.
 */
export const useSignContractViewModel = ({
  contractId,
  solicitudId,
  userId,
  onSuccess,
  onClose,
  dependencies
}: UseSignContractViewModelProps) => {
  const [signContractUseCase] = useState(
    () =>
      dependencies?.signContractUseCase ??
      new SignContractUseCase(new SolicitudRepositoryImpl())
  );

  const [signatureStatus, setSignatureStatus] =
    useState<ContractSignatureStatus>('COMPLETO');
  const [signedContractFile, setSignedContractFile] = useState<File | null>(
    null
  );
  const [fileError, setFileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSelectFile = useCallback((file: File) => {
    setSignedContractFile(file);
    setFileError(null);
  }, []);

  const handleRemoveFile = useCallback(() => {
    setSignedContractFile(null);
    setFileError(null);
  }, []);

  const handleValidationError = useCallback((message: string) => {
    setFileError(message);
    MessageToastCustom('error', 'Archivo inválido', message);
  }, []);

  const handleClose = useCallback(() => {
    if (loading) return;
    setSignatureStatus('COMPLETO');
    setSignedContractFile(null);
    setFileError(null);
    onClose();
  }, [loading, onClose]);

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

      if (!signedContractFile) {
        const message =
          'Debe adjuntar el archivo físico del contrato firmado para continuar.';
        setFileError(message);
        MessageToastCustom('error', 'Archivo requerido', message);
        return;
      }

      setLoading(true);
      try {
        await signContractUseCase.execute({
          contractId,
          signatureStatus,
          signedContractFile,
          solicitudId,
          documentTypeCode: SIGNED_CONTRACT_DOCUMENT_TYPE_CODE,
          userId
        });

        MessageToastCustom(
          'success',
          signatureStatus === 'COMPLETO'
            ? '¡Contrato Firmado!'
            : 'Firma Registrada',
          signatureStatus === 'COMPLETO'
            ? 'El contrato firmado fue cargado y formalizado por ambas partes. Se procede a la instalación.'
            : 'El documento y la firma fueron registrados. Falta la contraparte.'
        );
        onSuccess();
        setSignatureStatus('COMPLETO');
        setSignedContractFile(null);
        setFileError(null);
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
      onClose,
      onSuccess,
      signContractUseCase,
      signatureStatus,
      signedContractFile,
      solicitudId,
      userId
    ]
  );

  return {
    state: {
      signatureStatus,
      signedContractFile,
      fileError,
      loading
    },
    setters: {
      setSignatureStatus
    },
    handlers: {
      handleSelectFile,
      handleRemoveFile,
      handleValidationError,
      handleClose,
      handleSubmit
    }
  };
};
