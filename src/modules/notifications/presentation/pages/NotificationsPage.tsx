/**
 * NotificationsPage
 *
 * Orchestrates the enterprise Notification Center UI using `PageLayout` + `DataList`.
 *
 * Clean Architecture & SOLID:
 * - SRP: Only composes presentation subcomponents and connects callbacks from
 *        `useNotifications`. Business rules, filtering, sorting, and metrics
 *        live in the Domain layer (`NotificationQuery`).
 * - OCP: Columns, channels, priorities, and sort strategies are driven by
 *        declarative config (`notificationsConfig`) without modifying this page.
 * - DIP: Consumes `NotificationsProvider` and `useNotifications` abstractions;
 *        zero direct repository or HTTP client coupling.
 */
import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BellOff,
  CheckCircle2,
  RotateCcw,
  SearchX
} from 'lucide-react';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { DataList } from '@/shared/presentation/components/Table/DataList';
import { Alert } from '@/shared/presentation/components/Alert/Alert';
import { Button } from '@/shared/presentation/components/Button/Button';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import type { Notification } from '../../domain/model/Notification';
import type { NotificationSortKey } from '../../domain/model/NotificationQuery';
import { NotificationsProvider } from '../context/NotificationsContext';
import { useNotifications } from '../hooks/useNotifications';
import {
  NOTIFICATIONS_PAGE_SIZE,
  createNotificationColumns
} from '../config/notificationsConfig';
import { NotificationsHeader } from '../components/NotificationsHeader/NotificationsHeader';
import { NotificationsFiltersBar } from '../components/NotificationsFiltersBar/NotificationsFiltersBar';
import { NotificationDataRow } from '../components/NotificationDataRow/NotificationDataRow';
import { NotificationDetailModal } from '../components/NotificationDetailModal/NotificationDetailModal';
import './NotificationsPage.css';

// ── Sortable column header button ────────────────────────────────────────────

interface SortHeadButtonProps {
  label: string;
  sortKey: NotificationSortKey;
  activeKey: string;
  direction: 'asc' | 'desc';
  onToggle: (key: NotificationSortKey) => void;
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
      className={`notif-board-head__btn ${isSorted ? 'is-sorted' : ''}`}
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

// ── Inner page (must be inside NotificationsProvider) ────────────────────────

const NotificationsInner: React.FC<{ userId: string }> = ({ userId }) => {
  const {
    items,
    allNotifications,
    metrics,
    isLoading,
    isMarkingAll,
    pendingIds,
    error,
    tab,
    setTab,
    sortConfig,
    setSort,
    toggleSort,
    filter,
    setSearch,
    setChannel,
    setPriority,
    activeFilterCount,
    hasActiveFilters,
    clearFilters,
    markAsRead,
    markAllAsRead,
    refresh,
    clearError
  } = useNotifications();

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const columns = useMemo(() => createNotificationColumns(), []);

  const selectedNotification = useMemo<Notification | null>(() => {
    if (!selectedId) return null;
    return (
      allNotifications.find((n) => n.notificationId === selectedId) ??
      items.find((n) => n.notificationId === selectedId) ??
      null
    );
  }, [selectedId, allNotifications, items]);

  const handleMarkAsRead = useCallback(
    (id: string) => {
      void markAsRead(id, userId);
    },
    [markAsRead, userId]
  );

  const handleMarkAll = useCallback(() => {
    void markAllAsRead(userId);
  }, [markAllAsRead, userId]);

  const handleRefresh = useCallback(() => {
    void refresh(userId);
  }, [refresh, userId]);

  const handleSelectTabFromHeader = useCallback(
    (nextTab: 'all' | 'unread' | 'read') => {
      setTab(nextTab);
      if (nextTab === 'all' && filter.priority === 'URGENT') {
        setPriority('');
      }
    },
    [setTab, filter.priority, setPriority]
  );

  const handleFilterUrgent = useCallback(() => {
    if (tab === 'unread' && filter.priority === 'URGENT') {
      setPriority('');
      setTab('all');
      return;
    }
    setTab('unread');
    setPriority('URGENT');
  }, [tab, filter.priority, setTab, setPriority]);

  const handleInspect = useCallback((notification: Notification) => {
    setSelectedId(notification.notificationId);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedId(null);
  }, []);

  const emptyStateNode = useMemo(() => {
    if (hasActiveFilters) {
      return (
        <EmptyState
          variant="info"
          icon={SearchX}
          minHeight="240px"
          message="Sin coincidencias con los filtros actuales"
          description="Prueba ajustando el texto de búsqueda, el canal o la prioridad seleccionada."
          actionButton={
            <Button
              type="button"
              variant="outline"
              size="xs"
              leftIcon={<RotateCcw size={13} />}
              onClick={clearFilters}
            >
              Limpiar filtros
            </Button>
          }
        />
      );
    }

    if (tab === 'unread') {
      return (
        <EmptyState
          variant="success"
          icon={CheckCircle2}
          minHeight="240px"
          message="¡Estás completamente al día!"
          description="No tienes notificaciones pendientes por leer en este momento."
          actionButton={
            metrics.total > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setTab('all')}
              >
                Ver historial completo ({metrics.total})
              </Button>
            ) : undefined
          }
        />
      );
    }

    return (
      <EmptyState
        variant="default"
        icon={BellOff}
        minHeight="240px"
        message={
          tab === 'read'
            ? 'Aún no tienes notificaciones leídas'
            : 'Tu bandeja está vacía'
        }
        description="Cuando se generen alertas del sistema o avisos operativos aparecerán aquí."
      />
    );
  }, [hasActiveFilters, tab, metrics.total, clearFilters, setTab]);

  return (
    <PageLayout
      className="notif-layout"
      header={
        <NotificationsHeader
          metrics={metrics}
          activeTab={tab}
          activePriority={filter.priority}
          isLoading={isLoading}
          isMarkingAll={isMarkingAll}
          onSelectTab={handleSelectTabFromHeader}
          onFilterUrgent={handleFilterUrgent}
          onRefresh={handleRefresh}
          onMarkAllAsRead={handleMarkAll}
        />
      }
      filters={
        <NotificationsFiltersBar
          tab={tab}
          metrics={metrics}
          filter={filter}
          activeFilterCount={activeFilterCount}
          onTabChange={setTab}
          onSearchChange={setSearch}
          onChannelChange={setChannel}
          onPriorityChange={setPriority}
          onClearFilters={clearFilters}
        />
      }
    >
      <div className="notif-body">
        {error && (
          <Alert
            type="error"
            size="small"
            title="Error en la bandeja de notificaciones"
            message={error}
            dismissible
            onClose={clearError}
          />
        )}

        <div className="notif-board">
          {!isLoading && items.length > 0 && (
            <div className="notif-board-head" role="row">
              <SortHeadButton
                label="Notificación"
                sortKey="title"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Canal"
                sortKey="channel"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Prioridad"
                sortKey="priority"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Estado"
                sortKey="isRead"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <SortHeadButton
                label="Creada"
                sortKey="createdAt"
                activeKey={String(sortConfig.key)}
                direction={sortConfig.direction}
                onToggle={toggleSort}
              />
              <span className="notif-board-head__actions">Acciones</span>
            </div>
          )}

          <DataList<Notification>
            data={isLoading ? [] : items}
            columns={columns}
            isLoading={isLoading}
            loadingState={
              <CircularProgress label="Cargando notificaciones..." />
            }
            emptyState={emptyStateNode}
            gridClassName="notif-rows"
            containerClassName="notif-datalist"
            fullHeight
            pagination
            pageSize={NOTIFICATIONS_PAGE_SIZE}
            showRowsPerPage
            showTotalRecords
            showColumnModal
            showFilters
            sortConfig={sortConfig}
            onSort={(key, direction) => setSort(String(key), direction)}
            renderItem={(notification, _index, visibleColumns) => (
              <NotificationDataRow
                key={notification.notificationId}
                notification={notification}
                visibleColumns={visibleColumns}
                isPending={pendingIds.has(notification.notificationId)}
                onInspect={handleInspect}
                onMarkAsRead={handleMarkAsRead}
              />
            )}
          />
        </div>
      </div>

      <NotificationDetailModal
        notification={selectedNotification}
        isMarking={
          selectedNotification
            ? pendingIds.has(selectedNotification.notificationId)
            : false
        }
        onClose={handleCloseDetail}
        onMarkAsRead={handleMarkAsRead}
      />
    </PageLayout>
  );
};

// ── Public page ───────────────────────────────────────────────────────────────

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  if (!user?.userId) return null;

  return (
    <NotificationsProvider userId={user.userId} pollInterval={60_000 * 5}>
      <NotificationsInner userId={user.userId} />
    </NotificationsProvider>
  );
};
