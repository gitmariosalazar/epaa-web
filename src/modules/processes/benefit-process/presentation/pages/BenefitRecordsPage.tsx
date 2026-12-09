import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { DataList } from '@/shared/presentation/components/Table/DataList';
import { AlertTriangle, ArrowUpDown } from 'lucide-react';
import type { BenefitRecordResponseDto } from '../../domain/dto/benefit-process.dto';
import { createBenefitRecordColumns } from '../config/benefitRecordsConfig';
import { useBenefitRecords } from '../hooks/useBenefitRecords';
import { BenefitRecordsHeader } from '../components/BenefitRecordsHeader';
import { BenefitRecordsFiltersBar } from '../components/BenefitRecordsFiltersBar';
import { BenefitRecordRow } from '../components/BenefitRecordRow';
import { RevokeBenefitModal } from '../components/RevokeBenefitModal';
import '../styles/BenefitProcess.css';
import '../styles/BenefitRecordsPage.css';

/**
 * BenefitRecordsPage
 *
 * Orchestrator page for the Padrón e Historial de Beneficios Sociales.
 *
 * Clean Architecture & SOLID:
 * - SRP: Composes `PageLayout` (anchored `header` + `filters` + scrollable body),
 *        `DataList`, presentational subcomponents, and `RevokeBenefitModal`.
 *        Data fetching, filtering, pagination, and sorting live in `useBenefitRecords`.
 * - OCP: Columns, filter catalogs, and sort rules are driven by declarative config.
 * - DIP: Depends on presentation hook + shared `PageLayout`/`DataList` abstractions;
 *        zero direct repository or HTTP coupling.
 */
export const BenefitRecordsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    records,
    total,
    page,
    pageSize,
    isLoading,
    error,
    draftFilters,
    hasCustomFilters,
    sortConfig,
    setBenefitTypeFilter,
    setStatusFilter,
    setConnectionQueryDraft,
    setClientIdDraft,
    applyFilters,
    resetFilters,
    refresh,
    setPage,
    toggleSort,
    setSort
  } = useBenefitRecords();

  const [revokeTarget, setRevokeTarget] =
    useState<BenefitRecordResponseDto | null>(null);

  const columns = useMemo(() => createBenefitRecordColumns(), []);

  const handleBackToRequests = useCallback(() => {
    navigate('/benefit-process/list');
  }, [navigate]);

  const handleOpenRequest = useCallback(
    (requestId: string) => {
      navigate(`/benefit-process/requests/${encodeURIComponent(requestId)}`);
    },
    [navigate]
  );

  const handleCloseRevokeModal = useCallback(() => {
    setRevokeTarget(null);
  }, []);

  const handleRevokeSuccess = useCallback(() => {
    setRevokeTarget(null);
    refresh();
  }, [refresh]);

  return (
    <PageLayout
      className="bp-records-layout"
      header={
        <BenefitRecordsHeader
          total={total}
          isLoading={isLoading}
          onBackToRequests={handleBackToRequests}
          onRefresh={refresh}
        />
      }
      filters={
        <BenefitRecordsFiltersBar
          filters={draftFilters}
          hasCustomFilters={hasCustomFilters}
          isLoading={isLoading}
          onBenefitTypeChange={setBenefitTypeFilter}
          onStatusChange={setStatusFilter}
          onConnectionIdChange={setConnectionQueryDraft}
          onClientIdChange={setClientIdDraft}
          onSubmit={applyFilters}
          onReset={resetFilters}
        />
      }
    >
      <div className="bp-records-body">
        {error && (
          <div className="bp-alert bp-alert--danger" role="alert">
            <div className="bp-alert__content">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="bp-records-board">
          {!isLoading && records.length > 0 && (
            <div className="bp-records-head" role="row">
              <button
                type="button"
                className={`bp-records-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-records-head__btn ${sortConfig?.key === 'clientName' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('clientName')}
              >
                <span>Beneficiario</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-records-head__btn ${sortConfig?.key === 'benefitTypeCode' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('benefitTypeCode')}
              >
                <span>Beneficio</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-records-head__btn ${sortConfig?.key === 'resolutionNumber' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('resolutionNumber')}
              >
                <span>Resolución / Trámite</span>
                <ArrowUpDown size={11} />
              </button>
              <span>CONADIS / Grado</span>
              <button
                type="button"
                className={`bp-records-head__btn ${sortConfig?.key === 'startDate' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('startDate')}
              >
                <span>Vigencia</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-records-head__btn ${sortConfig?.key === 'status' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('status')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="bp-records-head__action">Acción</span>
            </div>
          )}

          <DataList<BenefitRecordResponseDto>
            data={isLoading ? [] : records}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <div className="bp-empty-box">
                No existen beneficios registrados con los criterios indicados.
              </div>
            }
            gridClassName="bp-records-rows"
            containerClassName="bp-records-datalist"
            fullHeight={true}
            pagination={true}
            serverSidePagination={true}
            totalRecords={total}
            currentPage={page}
            pageSize={pageSize}
            onPageChange={setPage}
            showRowsPerPage={false}
            showColumnModal={true}
            showFilters={true}
            showTotalRecords={true}
            sortConfig={sortConfig}
            onSort={(key, direction) => setSort(String(key), direction)}
            renderItem={(record) => (
              <BenefitRecordRow
                key={record.benefitId}
                record={record}
                onOpenRequest={handleOpenRequest}
                onRevoke={setRevokeTarget}
              />
            )}
          />
        </div>
      </div>

      <RevokeBenefitModal
        isOpen={revokeTarget !== null}
        onClose={handleCloseRevokeModal}
        record={revokeTarget}
        onSuccess={handleRevokeSuccess}
      />
    </PageLayout>
  );
};
