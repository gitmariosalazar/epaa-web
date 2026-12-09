import React, { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import {
  HttpDocumentPreviewTransport,
  type DocumentPreviewTransport,
} from '@/shared/files';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';
import { OwnerProcessRepositoryImpl } from '../../infrastructure/repositories/OwnerProcessRepositoryImpl';
import { ResolveOwnerDocumentPreviewUseCase } from '../../application/usecases/ResolveOwnerDocumentPreviewUseCase';
import { GetOwnerRequirementsUseCase } from '../../application/usecases/GetOwnerRequirementsUseCase';
import { SubmitOwnerChangeRequestUseCase } from '../../application/usecases/SubmitOwnerChangeRequestUseCase';
import { ValidateOwnerChangeDocumentsUseCase } from '../../application/usecases/ValidateOwnerChangeDocumentsUseCase';
import { ResubmitOwnerChangeDocumentsUseCase } from '../../application/usecases/ResubmitOwnerChangeDocumentsUseCase';
import { UploadOwnerPaymentReceiptUseCase } from '../../application/usecases/UploadOwnerPaymentReceiptUseCase';
import { ValidateOwnerPaymentReceiptUseCase } from '../../application/usecases/ValidateOwnerPaymentReceiptUseCase';
import { AdvanceOwnerChangeStatusUseCase } from '../../application/usecases/AdvanceOwnerChangeStatusUseCase';
import { ExecuteDirectOwnerChangeUseCase } from '../../application/usecases/ExecuteDirectOwnerChangeUseCase';
import { ListOwnerChangeRequestsUseCase } from '../../application/usecases/ListOwnerChangeRequestsUseCase';
import { GetOwnerChangeRequestDetailUseCase } from '../../application/usecases/GetOwnerChangeRequestDetailUseCase';
import { GetCurrentOwnerUseCase } from '../../application/usecases/GetCurrentOwnerUseCase';
import { FindConnectionsForOwnerUseCase } from '../../application/usecases/FindConnectionsForOwnerUseCase';
import { GetOwnerHistoryByConnectionUseCase } from '../../application/usecases/GetOwnerHistoryByConnectionUseCase';
import { GetOwnerHistoryByClientUseCase } from '../../application/usecases/GetOwnerHistoryByClientUseCase';
import {
  GetUnifiedDocumentPreviewUseCase,
  LookupOwnerClientUseCase,
} from '../../application/usecases/GetUnifiedDocumentPreviewUseCase';

/**
 * Contenedor DI del módulo Cambio de Propietario (Clean Architecture + DIP).
 * Centraliza la instanciación única de todos los Casos de Uso inyectando la abstracción del repositorio.
 */
export interface OwnerProcessContextValue {
  getRequirementsUseCase: GetOwnerRequirementsUseCase;
  submitRequestUseCase: SubmitOwnerChangeRequestUseCase;
  validateDocumentsUseCase: ValidateOwnerChangeDocumentsUseCase;
  resubmitDocumentsUseCase: ResubmitOwnerChangeDocumentsUseCase;
  uploadPaymentReceiptUseCase: UploadOwnerPaymentReceiptUseCase;
  validatePaymentReceiptUseCase: ValidateOwnerPaymentReceiptUseCase;
  advanceStatusUseCase: AdvanceOwnerChangeStatusUseCase;
  executeDirectChangeUseCase: ExecuteDirectOwnerChangeUseCase;
  listRequestsUseCase: ListOwnerChangeRequestsUseCase;
  getRequestDetailUseCase: GetOwnerChangeRequestDetailUseCase;
  getCurrentOwnerUseCase: GetCurrentOwnerUseCase;
  findConnectionsByQueryUseCase: FindConnectionsForOwnerUseCase;
  getHistoryByConnectionUseCase: GetOwnerHistoryByConnectionUseCase;
  getHistoryByClientUseCase: GetOwnerHistoryByClientUseCase;
  getUnifiedDocumentPreviewUseCase: GetUnifiedDocumentPreviewUseCase;
  resolveDocumentPreviewUseCase: ResolveOwnerDocumentPreviewUseCase;
  lookupOwnerClientUseCase: LookupOwnerClientUseCase;
}

const OwnerProcessContext = createContext<OwnerProcessContextValue | undefined>(
  undefined,
);

interface OwnerProcessProviderProps {
  children: ReactNode;
  repository?: OwnerProcessRepository;
  documentPreviewTransport?: DocumentPreviewTransport;
}

export const OwnerProcessProvider: React.FC<OwnerProcessProviderProps> = ({
  children,
  repository,
  documentPreviewTransport,
}) => {
  const value = useMemo<OwnerProcessContextValue>(() => {
    const repo = repository ?? new OwnerProcessRepositoryImpl();
    const previewTransport =
      documentPreviewTransport ?? new HttpDocumentPreviewTransport();
    return {
      getRequirementsUseCase: new GetOwnerRequirementsUseCase(repo),
      submitRequestUseCase: new SubmitOwnerChangeRequestUseCase(repo),
      validateDocumentsUseCase: new ValidateOwnerChangeDocumentsUseCase(repo),
      resubmitDocumentsUseCase: new ResubmitOwnerChangeDocumentsUseCase(repo),
      uploadPaymentReceiptUseCase: new UploadOwnerPaymentReceiptUseCase(repo),
      validatePaymentReceiptUseCase: new ValidateOwnerPaymentReceiptUseCase(
        repo,
      ),
      advanceStatusUseCase: new AdvanceOwnerChangeStatusUseCase(repo),
      executeDirectChangeUseCase: new ExecuteDirectOwnerChangeUseCase(repo),
      listRequestsUseCase: new ListOwnerChangeRequestsUseCase(repo),
      getRequestDetailUseCase: new GetOwnerChangeRequestDetailUseCase(repo),
      getCurrentOwnerUseCase: new GetCurrentOwnerUseCase(repo),
      findConnectionsByQueryUseCase: new FindConnectionsForOwnerUseCase(repo),
      getHistoryByConnectionUseCase: new GetOwnerHistoryByConnectionUseCase(
        repo,
      ),
      getHistoryByClientUseCase: new GetOwnerHistoryByClientUseCase(repo),
      getUnifiedDocumentPreviewUseCase: new GetUnifiedDocumentPreviewUseCase(
        repo,
      ),
      resolveDocumentPreviewUseCase: new ResolveOwnerDocumentPreviewUseCase(
        repo,
        previewTransport,
      ),
      lookupOwnerClientUseCase: new LookupOwnerClientUseCase(repo),
    };
  }, [repository, documentPreviewTransport]);

  return (
    <OwnerProcessContext.Provider value={value}>
      {children}
    </OwnerProcessContext.Provider>
  );
};

export function useOwnerProcessContext(): OwnerProcessContextValue {
  const context = useContext(OwnerProcessContext);
  if (!context) {
    throw new Error(
      'useOwnerProcessContext debe utilizarse dentro de un OwnerProcessProvider',
    );
  }
  return context;
}
