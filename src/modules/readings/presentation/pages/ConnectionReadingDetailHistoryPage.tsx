import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FileSearch,
  RotateCcw,
  SearchX
} from 'lucide-react';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { DataList } from '@/shared/presentation/components/Table/DataList';
import { Alert } from '@/shared/presentation/components/Alert/Alert';
import { Button } from '@/shared/presentation/components/Button/Button';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import type {
  ConnectionReadingDetail,
  ConnectionReadingDetailSortKey
} from '../../domain/models/ConnectionReadingDetailHistory';
import { useConnectionReadingDetailHistory } from '../hooks/useConnectionReadingDetailHistory';
import {
  DETAIL_HISTORY_PAGE_SIZE,
  createConnectionReadingDetailColumns
} from '../config/connectionReadingDetailHistoryConfig';
import { ConnectionReadingHistoryHeader } from '../components/connection-reading-detail-history/ConnectionReadingHistoryHeader';
import { ConnectionReadingHistoryFiltersBar } from '../components/connection-reading-detail-history/ConnectionReadingHistoryFiltersBar';
import { ConnectionReadingDetailRow } from '../components/connection-reading-detail-history/ConnectionReadingDetailRow';
import {
  ConnectionReadingDetailModal,
  type ConnectionReadingDetailTab
} from '../components/connection-reading-detail-history/ConnectionReadingDetailModal';
import {
  UpdateMonthlySpecialReadingModal,
  type MonthlySpecialReadingEditTarget
} from '../components/monthly-special-reading-modal/UpdateMonthlySpecialReadingModal';
import '../styles/ConnectionReadingDetailHistoryPage.css';

// ── Sortable column header button ────────────────────────────────────────────

interface SortHeadButtonProps {
  label: string;
  sortKey: ConnectionReadingDetailSortKey;
  activeKey: string;
  direction: 'asc' | 'desc';
  onToggle: (key: ConnectionReadingDetailSortKey) => void;
}

const SortHeadButton: React.FC<SortHeadButtonProps> = ({
  label,
  sortKey,
  activeKey,
  direction,
  onToggle
}) => {
  const isSorted = activeKey === sortKey;
  return (
    <button
      type="button"
      className={`crdh-board-head__btn ${isSorted ? 'is-sorted' : ''}`}
      onClick={() => onToggle(sortKey)}
      aria-label={`Ordenar por ${label}`}
    >
      <span>{label}</span>
      {isSorted ? (
        direction === 'asc' ? (
          <ArrowUp size={11} />
        ) : (
          <ArrowDown size={11} />
        )
      ) : (
        <ArrowUpDown size={11} />
      )}
    </button>
  );
};

/**
 * ConnectionReadingDetailHistoryPage
 *
 * Orchestrator page for `GET /Readings/get-connection-reading-detail-history`.
 *
 * Clean Architecture & SOLID:
 * - SRP: Composes `PageLayout` (`header` + `filters` + scrollable body),
 *        `DataList`, presentational subcomponents, and `ConnectionReadingDetailModal`.
 * - OCP: Columns, range presets, and sort strategies come from config/domain.
 * - DIP: Consumes `useConnectionReadingDetailHistory` abstraction; zero direct
 *        repository or HTTP coupling.
 */
export const ConnectionReadingDetailHistoryPage: React.FC = () => {
  const {
    query,
    lastExecutedQuery,
    setCadastralKey,
    setFromMonth,
    setToMonth,
    applyMonthRange,
    rawRecords,
    records,
    summary,
    isLoading,
    hasSearched,
    error,
    validationError,
    clearError,
    localFilters,
    setLocalSearch,
    toggleOnlyWithPhotos,
    toggleOnlyWithObservations,
    toggleOnlyWithUpdates,
    hasLocalFilters,
    clearLocalFilters,
    sortConfig,
    setSort,
    toggleSort,
    executeSearch,
    refresh,
    resetAll
  } = useConnectionReadingDetailHistory();

  const [inspected, setInspected] = useState<{
    record: ConnectionReadingDetail;
    tab: ConnectionReadingDetailTab;
  } | null>(null);

  const [editTarget, setEditTarget] =
    useState<MonthlySpecialReadingEditTarget | null>(null);

  const columns = useMemo(() => createConnectionReadingDetailColumns(), []);

  const handleSubmit = useCallback(() => {
    void executeSearch();
  }, [executeSearch]);

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const handleInspect = useCallback(
    (
      record: ConnectionReadingDetail,
      initialTab: ConnectionReadingDetailTab = 'overview'
    ) => {
      setInspected({ record, tab: initialTab });
    },
    []
  );

  const handleCloseModal = useCallback(() => {
    setInspected(null);
  }, []);

  const handleOpenEdit = useCallback((record: ConnectionReadingDetail) => {
    setEditTarget({
      readingId: record.readingId,
      cadastralKey: record.connectionId,
      yearAndMonth: record.readingMonth,
      clientName: record.clientName,
      cardId: record.cardId
    });
  }, []);

  const handleCloseEdit = useCallback(() => {
    setEditTarget(null);
  }, []);

  const handleEditSuccess = useCallback(() => {
    setEditTarget(null);
    void refresh();
  }, [refresh]);

  const emptyStateNode = useMemo(() => {
    if (!hasSearched) {
      return (
        <EmptyState
          variant="info"
          icon={FileSearch}
          minHeight="250px"
          message="Consulta el historial detallado de una acometida"
          description="Ingresa la clave catastral (ej. 14-293) y selecciona el rango de meses para explorar lecturas, fotografías, coordenadas GPS y auditoría."
        />
      );
    }

    if (rawRecords.length > 0 && hasLocalFilters) {
      return (
        <EmptyState
          variant="warning"
          icon={SearchX}
          minHeight="240px"
          message="Ninguna lectura coincide con los filtros locales"
          description="Prueba limpiando el texto de búsqueda o los filtros de fotografías, observaciones y actualizaciones."
          actionButton={
            <Button
              type="button"
              variant="outline"
              size="xs"
              leftIcon={<RotateCcw size={13} />}
              onClick={clearLocalFilters}
            >
              Limpiar filtros locales
            </Button>
          }
        />
      );
    }

    return (
      <EmptyState
        variant="default"
        icon={SearchX}
        minHeight="240px"
        message="Sin lecturas encontradas en este rango"
        description={
          lastExecutedQuery
            ? `No existen lecturas registradas para la clave catastral ${lastExecutedQuery.cadastralKey} entre ${lastExecutedQuery.fromMonth} y ${lastExecutedQuery.toMonth}.`
            : 'Ajusta la clave catastral o amplía el rango de meses e intenta nuevamente.'
        }
      />
    );
  }, [
    hasSearched,
    rawRecords.length,
    hasLocalFilters,
    lastExecutedQuery,
    clearLocalFilters
  ]);

  const alertMessage = validationError || error;

  return (
    <PageLayout
      className="crdh-layout"
      header={
        <ConnectionReadingHistoryHeader
          summary={summary}
          lastExecutedQuery={lastExecutedQuery}
          isLoading={isLoading}
          canRefresh={Boolean(lastExecutedQuery || query.cadastralKey.trim())}
          canReset={Boolean(hasSearched || query.cadastralKey.trim())}
          onRefresh={handleRefresh}
          onReset={resetAll}
        />
      }
      filters={
        <ConnectionReadingHistoryFiltersBar
          query={query}
          summary={summary}
          localFilters={localFilters}
          hasLocalFilters={hasLocalFilters}
          isLoading={isLoading}
          onCadastralKeyChange={setCadastralKey}
          onFromMonthChange={setFromMonth}
          onToMonthChange={setToMonth}
          onApplyPreset={applyMonthRange}
          onSubmit={handleSubmit}
          onLocalSearchChange={setLocalSearch}
          onToggleOnlyWithPhotos={toggleOnlyWithPhotos}
          onToggleOnlyWithObservations={toggleOnlyWithObservations}
          onToggleOnlyWithUpdates={toggleOnlyWithUpdates}
          onClearLocalFilters={clearLocalFilters}
        />
      }
    >
      <div className="crdh-body">
        {alertMessage && (
          <Alert
            type={validationError ? 'warning' : 'error'}
            size="small"
            title={
              validationError
                ? 'Revisa los parámetros de búsqueda'
                : 'Error al consultar el historial'
            }
            message={alertMessage}
            dismissible
            onClose={clearError}
          />
        )}

        <div className="crdh-board">
          {!isLoading && records.length > 0 && (
            <div className="crdh-board-head" role="row">
              <SortHeadButton
                label="Periodo"
                sortKey="readingMonth"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Fecha de toma"
                sortKey="readingDate"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Lecturas / Consumo"
                sortKey="consumption"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Valor"
                sortKey="readingValue"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Novedad"
                sortKey="observation"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Evidencia & GPS"
                sortKey="photos"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <span className="crdh-board-head__actions">Acciones</span>
            </div>
          )}

          <DataList<ConnectionReadingDetail>
            data={isLoading ? [] : records}
            columns={columns}
            isLoading={isLoading}
            loadingState={
              <CircularProgress label="Consultando historial detallado de lecturas..." />
            }
            emptyState={emptyStateNode}
            gridClassName="crdh-rows"
            containerClassName="crdh-datalist"
            fullHeight
            pagination
            pageSize={DETAIL_HISTORY_PAGE_SIZE}
            showRowsPerPage
            showTotalRecords
            showColumnModal
            showFilters
            sortConfig={sortConfig}
            onSort={(key, direction) => setSort(String(key), direction)}
            renderItem={(record, _index, visibleColumns) => (
              <ConnectionReadingDetailRow
                key={record.readingId}
                record={record}
                visibleColumns={visibleColumns}
                onInspect={handleInspect}
                onEdit={handleOpenEdit}
              />
            )}
          />
        </div>
      </div>

      <ConnectionReadingDetailModal
        key={inspected ? `${inspected.record.readingId}-${inspected.tab}` : 'closed'}
        record={inspected?.record ?? null}
        initialTab={inspected?.tab ?? 'overview'}
        onClose={handleCloseModal}
        onEdit={handleOpenEdit}
      />

      <UpdateMonthlySpecialReadingModal
        isOpen={Boolean(editTarget)}
        target={editTarget}
        onClose={handleCloseEdit}
        onSuccess={handleEditSuccess}
      />
    </PageLayout>
  );
};
