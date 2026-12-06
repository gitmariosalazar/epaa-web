import React, { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { BenefitProcessRepository } from '../../domain/repositories/BenefitProcessRepository';
import { BenefitProcessRepositoryImpl } from '../../infrastructure/repositories/BenefitProcessRepositoryImpl';
import {
  AdvanceBenefitStatusUseCase,
  ExecuteDirectBenefitUseCase,
  FindConnectionsForBenefitUseCase,
  GetBenefitDocumentPreviewUseCase,
  GetBenefitRecordsByConnectionUseCase,
  GetBenefitRequestDetailUseCase,
  GetBenefitRequirementsUseCase,
  GetConnectionBenefitStatusUseCase,
  ListBenefitRecordsUseCase,
  ListBenefitRequestsUseCase,
  ResubmitBenefitDocumentsUseCase,
  RevokeBenefitUseCase,
  SubmitBenefitRequestUseCase,
  ValidateBenefitDocumentsUseCase,
} from '../../application/usecases/BenefitProcessUseCases';

export interface BenefitProcessContextValue {
  getRequirementsUseCase: GetBenefitRequirementsUseCase;
  submitRequestUseCase: SubmitBenefitRequestUseCase;
  validateDocumentsUseCase: ValidateBenefitDocumentsUseCase;
  resubmitDocumentsUseCase: ResubmitBenefitDocumentsUseCase;
  advanceStatusUseCase: AdvanceBenefitStatusUseCase;
  executeDirectBenefitUseCase: ExecuteDirectBenefitUseCase;
  revokeBenefitUseCase: RevokeBenefitUseCase;
  getConnectionStatusUseCase: GetConnectionBenefitStatusUseCase;
  findConnectionsByQueryUseCase: FindConnectionsForBenefitUseCase;
  listRequestsUseCase: ListBenefitRequestsUseCase;
  getRequestDetailUseCase: GetBenefitRequestDetailUseCase;
  listRecordsUseCase: ListBenefitRecordsUseCase;
  getRecordsByConnectionUseCase: GetBenefitRecordsByConnectionUseCase;
  getDocumentPreviewUseCase: GetBenefitDocumentPreviewUseCase;
}

const BenefitProcessContext = createContext<
  BenefitProcessContextValue | undefined
>(undefined);

interface BenefitProcessProviderProps {
  children: ReactNode;
  repository?: BenefitProcessRepository;
}

export const BenefitProcessProvider: React.FC<BenefitProcessProviderProps> = ({
  children,
  repository,
}) => {
  const value = useMemo<BenefitProcessContextValue>(() => {
    const repo = repository ?? new BenefitProcessRepositoryImpl();
    return {
      getRequirementsUseCase: new GetBenefitRequirementsUseCase(repo),
      submitRequestUseCase: new SubmitBenefitRequestUseCase(repo),
      validateDocumentsUseCase: new ValidateBenefitDocumentsUseCase(repo),
      resubmitDocumentsUseCase: new ResubmitBenefitDocumentsUseCase(repo),
      advanceStatusUseCase: new AdvanceBenefitStatusUseCase(repo),
      executeDirectBenefitUseCase: new ExecuteDirectBenefitUseCase(repo),
      revokeBenefitUseCase: new RevokeBenefitUseCase(repo),
      getConnectionStatusUseCase: new GetConnectionBenefitStatusUseCase(repo),
      findConnectionsByQueryUseCase: new FindConnectionsForBenefitUseCase(repo),
      listRequestsUseCase: new ListBenefitRequestsUseCase(repo),
      getRequestDetailUseCase: new GetBenefitRequestDetailUseCase(repo),
      listRecordsUseCase: new ListBenefitRecordsUseCase(repo),
      getRecordsByConnectionUseCase: new GetBenefitRecordsByConnectionUseCase(
        repo,
      ),
      getDocumentPreviewUseCase: new GetBenefitDocumentPreviewUseCase(repo),
    };
  }, [repository]);

  return (
    <BenefitProcessContext.Provider value={value}>
      {children}
    </BenefitProcessContext.Provider>
  );
};

export function useBenefitProcessContext(): BenefitProcessContextValue {
  const ctx = useContext(BenefitProcessContext);
  if (!ctx) {
    throw new Error(
      'useBenefitProcessContext debe utilizarse dentro de BenefitProcessProvider',
    );
  }
  return ctx;
}
