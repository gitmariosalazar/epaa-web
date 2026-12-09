import React, { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import {
  HttpDocumentPreviewTransport,
  type DocumentPreviewTransport,
} from '@/shared/files';
import type { SuspensionProcessRepository } from '../../domain/repositories/SuspensionProcessRepository';
import { SuspensionProcessRepositoryImpl } from '../../infrastructure/repositories/SuspensionProcessRepositoryImpl';
import { ResolveSuspensionDocumentPreviewUseCase } from '../../application/usecases/ResolveSuspensionDocumentPreviewUseCase';
import {
  AdvanceSuspensionStatusUseCase,
  ExecuteDirectSuspensionUseCase,
  FindConnectionsForSuspensionUseCase,
  FindSuspensionTechniciansUseCase,
  GetConnectionSuspensionStatusUseCase,
  GetSuspensionDocumentPreviewUseCase,
  GetSuspensionHistoryByConnectionUseCase,
  GetSuspensionHistoryUseCase,
  GetSuspensionProcessRequirementsUseCase,
  GetSuspensionRequestDetailUseCase,
  IssueSuspensionCutOrderUseCase,
  ListSuspensionRequestsUseCase,
  ResubmitSuspensionDocumentsUseCase,
  SubmitSuspensionRequestUseCase,
  UploadSuspensionFieldEvidenceUseCase,
  UploadSuspensionPaymentReceiptUseCase,
  ValidateSuspensionDocumentsUseCase,
  ValidateSuspensionPaymentReceiptUseCase,
} from '../../application/usecases/SuspensionProcessUseCases';

export interface SuspensionProcessContextValue {
  getRequirementsUseCase: GetSuspensionProcessRequirementsUseCase;
  submitRequestUseCase: SubmitSuspensionRequestUseCase;
  validateDocumentsUseCase: ValidateSuspensionDocumentsUseCase;
  resubmitDocumentsUseCase: ResubmitSuspensionDocumentsUseCase;
  uploadPaymentReceiptUseCase: UploadSuspensionPaymentReceiptUseCase;
  validatePaymentReceiptUseCase: ValidateSuspensionPaymentReceiptUseCase;
  issueCutOrderUseCase: IssueSuspensionCutOrderUseCase;
  findTechniciansUseCase: FindSuspensionTechniciansUseCase;
  uploadFieldEvidenceUseCase: UploadSuspensionFieldEvidenceUseCase;
  advanceStatusUseCase: AdvanceSuspensionStatusUseCase;
  executeDirectSuspensionUseCase: ExecuteDirectSuspensionUseCase;
  getConnectionStatusUseCase: GetConnectionSuspensionStatusUseCase;
  findConnectionsByQueryUseCase: FindConnectionsForSuspensionUseCase;
  listRequestsUseCase: ListSuspensionRequestsUseCase;
  getRequestDetailUseCase: GetSuspensionRequestDetailUseCase;
  getSuspensionHistoryUseCase: GetSuspensionHistoryUseCase;
  getHistoryByConnectionUseCase: GetSuspensionHistoryByConnectionUseCase;
  getDocumentPreviewUseCase: GetSuspensionDocumentPreviewUseCase;
  resolveDocumentPreviewUseCase: ResolveSuspensionDocumentPreviewUseCase;
}

const SuspensionProcessContext = createContext<
  SuspensionProcessContextValue | undefined
>(undefined);

interface SuspensionProcessProviderProps {
  children: ReactNode;
  repository?: SuspensionProcessRepository;
  documentPreviewTransport?: DocumentPreviewTransport;
}

export const SuspensionProcessProvider: React.FC<
  SuspensionProcessProviderProps
> = ({ children, repository, documentPreviewTransport }) => {
  const value = useMemo<SuspensionProcessContextValue>(() => {
    const repo = repository ?? new SuspensionProcessRepositoryImpl();
    const previewTransport =
      documentPreviewTransport ?? new HttpDocumentPreviewTransport();
    return {
      getRequirementsUseCase: new GetSuspensionProcessRequirementsUseCase(repo),
      submitRequestUseCase: new SubmitSuspensionRequestUseCase(repo),
      validateDocumentsUseCase: new ValidateSuspensionDocumentsUseCase(repo),
      resubmitDocumentsUseCase: new ResubmitSuspensionDocumentsUseCase(repo),
      uploadPaymentReceiptUseCase: new UploadSuspensionPaymentReceiptUseCase(
        repo,
      ),
      validatePaymentReceiptUseCase:
        new ValidateSuspensionPaymentReceiptUseCase(repo),
      issueCutOrderUseCase: new IssueSuspensionCutOrderUseCase(repo),
      findTechniciansUseCase: new FindSuspensionTechniciansUseCase(repo),
      uploadFieldEvidenceUseCase: new UploadSuspensionFieldEvidenceUseCase(
        repo,
      ),
      advanceStatusUseCase: new AdvanceSuspensionStatusUseCase(repo),
      executeDirectSuspensionUseCase: new ExecuteDirectSuspensionUseCase(repo),
      getConnectionStatusUseCase: new GetConnectionSuspensionStatusUseCase(
        repo,
      ),
      findConnectionsByQueryUseCase: new FindConnectionsForSuspensionUseCase(
        repo,
      ),
      listRequestsUseCase: new ListSuspensionRequestsUseCase(repo),
      getRequestDetailUseCase: new GetSuspensionRequestDetailUseCase(repo),
      getSuspensionHistoryUseCase: new GetSuspensionHistoryUseCase(repo),
      getHistoryByConnectionUseCase:
        new GetSuspensionHistoryByConnectionUseCase(repo),
      getDocumentPreviewUseCase: new GetSuspensionDocumentPreviewUseCase(repo),
      resolveDocumentPreviewUseCase: new ResolveSuspensionDocumentPreviewUseCase(
        repo,
        previewTransport,
      ),
    };
  }, [repository, documentPreviewTransport]);

  return (
    <SuspensionProcessContext.Provider value={value}>
      {children}
    </SuspensionProcessContext.Provider>
  );
};

export function useSuspensionProcessContext(): SuspensionProcessContextValue {
  const ctx = useContext(SuspensionProcessContext);
  if (!ctx) {
    throw new Error(
      'useSuspensionProcessContext debe utilizarse dentro de SuspensionProcessProvider',
    );
  }
  return ctx;
}
