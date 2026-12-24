import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Layers, MapPin } from 'lucide-react';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import type {
  AdvanceDashboardStatsFilter,
  DashboardUpdatedRecordsFilter
} from '../../../domain/models/DashboardStats';
import { useConnectionDashboard } from '../../hooks/useConnectionDashboard';
import { DashboardUpdateTab } from '../../components/Dashboard/DashboardUpdateTab';
import { DashboardGeneralTab } from '../../components/Dashboard/DashboardGeneralTab';
import { DashboardMapTab } from '../../components/Dashboard/DashboardMapTab';
import styles from './ConnectionsDashboardPage.module.css';

type DashboardTab = 'update' | 'general' | 'map';

export const ConnectionsDashboardPage: React.FC = () => {
  const {
    data,
    liveData,
    updatedRecords,
    isLoading,
    isRefreshing,
    isLoadingLive,
    isLoadingRecords,
    error,
    recordsError,
    fetchStats,
    fetchUpdatedRecords,
    fetchLiveData
  } = useConnectionDashboard();

  const [activeTab, setActiveTab] = useState<DashboardTab>('update');
  const [availableSectors, setAvailableSectors] = useState<number[]>([]);
  const [availableZones, setAvailableZones] = useState<number[]>([]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (!data) return;
    if (availableSectors.length === 0 && data.porSectores.length > 0) {
      setAvailableSectors(
        [...new Set(data.porSectores.map((s) => s.sector))].sort(
          (a, b) => a - b
        )
      );
    }
    if (availableZones.length === 0 && data.porZonas.length > 0) {
      setAvailableZones(
        [
          ...new Set(
            data.porZonas
              .map((z) => z.zona_id)
              .filter((z): z is number => z !== null && z !== undefined)
          )
        ].sort((a, b) => a - b)
      );
    }
  }, [data, availableSectors.length, availableZones.length]);

  useEffect(() => {
    if (activeTab === 'map') {
      void fetchLiveData();
    }
  }, [activeTab, fetchLiveData]);

  const handleApplyDateFilter = useCallback(
    (filter: AdvanceDashboardStatsFilter) => {
      void fetchStats(filter);
    },
    [fetchStats]
  );

  const handleFetchUpdatedRecords = useCallback(
    (filter: DashboardUpdatedRecordsFilter) => {
      void fetchUpdatedRecords(filter);
    },
    [fetchUpdatedRecords]
  );

  if (isLoading && !data) {
    return (
      <div className={styles.loadingWrapper}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <Activity size={32} className="animate-spin" />
          <span>Cargando estadísticas de avance...</span>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className={styles.errorWrapper}>
        <p>No se pudo cargar el dashboard: {error}</p>
      </div>
    );
  }

  if (!data) return null;

  const headerContent = (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        <h1 className={styles.title}>Dashboard de Acometidas</h1>
        <p className={styles.subtitle}>
          Monitoreo del progreso de actualización, fachadas y avances.
        </p>
      </div>

      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'update' ? styles.active : ''}`}
          onClick={() => setActiveTab('update')}
        >
          <Activity size={16} /> Progreso de Actualización
        </button>
        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'general' ? styles.active : ''}`}
          onClick={() => setActiveTab('general')}
        >
          <Layers size={16} /> Infraestructura General
        </button>
        <button
          type="button"
          className={`${styles.tabButton} ${activeTab === 'map' ? styles.active : ''}`}
          onClick={() => setActiveTab('map')}
        >
          <MapPin size={16} /> Mapa de Avance
        </button>
      </div>
    </header>
  );

  return (
    <PageLayout
      header={headerContent}
      className={`${styles.dashboardContainer} reading-images-page`}
    >
      {error && (
        <div className={styles.inlineErrorBanner}>
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'update' && (
        <DashboardUpdateTab
          data={data}
          availableSectors={availableSectors}
          availableZones={availableZones}
          updatedRecords={updatedRecords}
          isRefreshing={isRefreshing}
          isLoadingRecords={isLoadingRecords}
          recordsError={recordsError}
          onApplyDateFilter={handleApplyDateFilter}
          onFetchUpdatedRecords={handleFetchUpdatedRecords}
        />
      )}

      {activeTab === 'general' && <DashboardGeneralTab data={data} />}

      {activeTab === 'map' && (
        <DashboardMapTab liveData={liveData} isLoading={isLoadingLive} />
      )}
    </PageLayout>
  );
};
