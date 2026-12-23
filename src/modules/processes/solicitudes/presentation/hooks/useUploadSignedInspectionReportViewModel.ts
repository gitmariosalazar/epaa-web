import { useCallback, useState } from 'react';
import { UploadSignedInspectionReportUseCase } from '../../application/usecases/UploadSignedInspectionReportUseCase';
import { SIGNED_INSPECTION_REPORT_DOCUMENT_TYPE_CODE } from '../../domain/constants/InspectionReportSigningConfig';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

export interface UploadSignedInspectionReportViewModelDependencies {
  readonly uploadSignedInspectionReportUseCase?: UploadSignedInspectionReportUseCase;
}

export interface UseUploadSignedInspectionReportViewModelProps {
  readonly reportId: string;
  readonly solicitudId?: string;
  readonly userId: string;
  readonly onSuccess: () => void;
  readonly onClose: () => void;
  readonly dependencies?: UploadSignedInspectionReportViewModelDependencies;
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
 * useUploadSignedInspectionReportViewModel — Presentation ViewModel (MVVM + SRP + DIP)
 *
 * Manages signed inspection report PDF selection, validation errors,
 * and execution of `UploadSignedInspectionReportUseCase`. Zero `any`.
 */
export const useUploadSignedInspectionReportViewModel = ({
  reportId,
  solicitudId,
  userId,
  onSuccess,
  onClose,
  dependencies
}: UseUploadSignedInspectionReportViewModelProps) => {
  const [uploadUseCase] = useState(
    () =>
      dependencies?.uploadSignedInspectionReportUseCase ??
      new UploadSignedInspectionReportUseCase(new SolicitudRepositoryImpl())
  );

  const [signedReportFile, setSignedReportFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSelectFile = useCallback((file: File) => {
    setSignedReportFile(file);
    setFileError(null);
  }, []);

  const handleRemoveFile = useCallback(() => {
    setSignedReportFile(null);
    setFileError(null);
  }, []);

  const handleValidationError = useCallback((message: string) => {
    setFileError(message);
    MessageToastCustom('error', 'Archivo inválido', message);
  }, []);

  const handleClose = useCallback(() => {
    if (loading) return;
    setSignedReportFile(null);
    setFileError(null);
    onClose();
  }, [loading, onClose]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!reportId) {
        MessageToastCustom(
          'error',
          'Error',
          'No se encontró el ID del informe técnico. Recargue la página.'
        );
        return;
      }

      if (!userId) {
        MessageToastCustom(
          'error',
          'Sesión requerida',
          'No se encontró el usuario autenticado. Inicie sesión nuevamente.'
        );
        return;
      }

      if (!signedReportFile) {
        const message =
          'Debe adjuntar el archivo PDF firmado del informe técnico para continuar.';
        setFileError(message);
        MessageToastCustom('error', 'Archivo requerido', message);
        return;
      }

      setLoading(true);
      try {
        await uploadUseCase.execute({
          reportId,
          signedReportFile,
          solicitudId,
          documentTypeCode: SIGNED_INSPECTION_REPORT_DOCUMENT_TYPE_CODE,
          userId
        });

        MessageToastCustom(
          'success',
          'Informe PDF Firmado Cargado',
          'El documento firmado fue registrado exitosamente. Ahora puede emitir el dictamen técnico.'
        );
        onSuccess();
        setSignedReportFile(null);
        setFileError(null);
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error al subir documento',
          getErrorMessage(
            err,
            'No se pudo subir el informe técnico PDF firmado.'
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [
      onClose,
      onSuccess,
      reportId,
      signedReportFile,
      solicitudId,
      uploadUseCase,
      userId
    ]
  );

  return {
    state: {
      signedReportFile,
      fileError,
      loading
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
