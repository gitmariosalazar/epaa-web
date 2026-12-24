import React, { useMemo } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Gauge,
  Layers,
  Navigation,
  Target
} from 'lucide-react';
import { GradientAreaChart } from '@/shared/presentation/components/Charts/GradientAreaChart';
import {
  DonutChart,
  type DonutSlice
} from '@/shared/presentation/components/Charts/DonutChart';
import {
  Table,
  type Column
} from '@/shared/presentation/components/Table/Table';
import { ProgressBar } from '@/shared/presentation/components/ProgressBar/ProgressBar';
import { getTrafficLightColor } from '@/shared/presentation/utils/colors/traffic-lights.colors';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import type {
  AdvanceDashboardStatsFilter,
  DashboardAdvanceResponse,
  DashboardSectorAdvanceItem,
  DashboardUpdatedRecordsFilter,
  DashboardUpdatedRecordsResponse,
  DashboardZoneAdvanceItem
} from '../../../domain/models/DashboardStats';
import { DashboardDateFilterBar } from './DashboardDateFilterBar';
import { DashboardDateAdvanceSection } from './DashboardDateAdvanceSection';
import { DashboardUpdatedRecordsSection } from './DashboardUpdatedRecordsSection';
import { exportAdvanceDashboardToExcel } from '../../utils/dashboardExport.utils';
import styles from '../../pages/ConnectionsDashboardPage/ConnectionsDashboardPage.module.css';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { MdLocationOn } from 'react-icons/md';

interface DashboardUpdateTabProps {
  data: DashboardAdvanceResponse;
  availableSectors: number[];
  availableZones: number[];
  updatedRecords: DashboardUpdatedRecordsResponse | null;
  isRefreshing: boolean;
  isLoadingRecords: boolean;
  recordsError: string | null;
  onApplyDateFilter: (filter: AdvanceDashboardStatsFilter) => void;
  onFetchUpdatedRecords: (filter: DashboardUpdatedRecordsFilter) => void;
}

export const DashboardUpdateTab: React.FC<DashboardUpdateTabProps> = ({
  data,
  availableSectors,
  availableZones,
  updatedRecords,
  isRefreshing,
  isLoadingRecords,
  recordsError,
  onApplyDateFilter,
  onFetchUpdatedRecords
}) => {
  const appliedFilter = data.avancePorFecha?.filtro;
  const isRangeMode = Boolean(
    appliedFilter && appliedFilter.fechaInicio !== appliedFilter.fechaFin
  );
  const activePeriodLabel =
    isRangeMode && appliedFilter
      ? `${appliedFilter.fechaInicio} → ${appliedFilter.fechaFin}`
      : (appliedFilter?.fechaReferencia ?? 'Hoy');
  const activeSnapshot = isRangeMode
    ? data.avancePorFecha?.enRango
    : data.avancePorFecha?.enFecha;

  const updatedConnectionsInPeriod = isRangeMode
    ? (data.resumen.actualizaciones_en_rango ??
      data.avancePorFecha?.enRango?.acometidas ??
      data.resumen.actualizaciones_hoy)
    : data.resumen.actualizaciones_hoy;

  const updatedMetersInPeriod = isRangeMode
    ? (data.actualizacionMedidores.actualizados_en_rango ??
      data.avancePorFecha?.enRango?.medidoresActualizados ??
      data.actualizacionMedidores.actualizados_en_fecha)
    : data.actualizacionMedidores.actualizados_en_fecha;

  const totalCompletedConnections =
    data.resumen.total_completadas ??
    data.porSectores.reduce((sum, item) => sum + item.totalActualizadas, 0);

  const totalPendingConnections =
    data.resumen.total_pendientes ??
    Math.max(data.resumen.total_universo - totalCompletedConnections, 0);

  const zonasColumns = useMemo<Column<DashboardZoneAdvanceItem>[]>(
    () => [
      {
        header: 'ID Zona',
        accessor: (item) => (
          <strong>
            {item.zona_id !== null ? `Zona ${item.zona_id}` : 'Sin Zona'}
          </strong>
        )
      },
      {
        header: 'Total Acometidas',
        accessor: (item) => item.total.toLocaleString()
      },
      {
        header: 'Completados (100%)',
        accessor: (item) => (
          <span className={`${styles.badge} ${styles.success}`}>
            {item.completados.toLocaleString()}
          </span>
        )
      },
      {
        header: 'Pendientes (Faltan datos)',
        accessor: (item) => (
          <span className={`${styles.badge} ${styles.warning}`}>
            {item.pendientes.toLocaleString()}
          </span>
        )
      },
      {
        header: 'Progreso',
        accessor: (item) => {
          const total = Number(item.total);
          const completados = Number(item.completados);
          const pct =
            total > 0 ? ((completados / total) * 100).toFixed(1) : '0';
          return (
            <ProgressBar
              value={Number(pct)}
              color={getTrafficLightColor(Number(pct))}
            />
          );
        }
      }
    ],
    []
  );

  const sectoresColumns = useMemo<Column<DashboardSectorAdvanceItem>[]>(
    () => [
      {
        header: 'Sector',
        accessor: (item) => <strong>Sector {item.sector}</strong>
      },
      {
        header: 'Total',
        accessor: (item) => item.total.toLocaleString(),
        isNumeric: true
      },
      {
        header: 'Actualizadas',
        accessor: (item) => (
          <span className={`${styles.badge} ${styles.success}`}>
            {item.totalActualizadas.toLocaleString()}
          </span>
        ),
        isNumeric: true
      },
      {
        header: 'Pendientes',
        accessor: (item) => (
          <span className={`${styles.badge} ${styles.warning}`}>
            {item.pendientes.toLocaleString()}
          </span>
        ),
        isNumeric: true
      },
      {
        header: 'Fachadas',
        accessor: (item) => (
          <div className={styles.metricInlineCell}>
            <span className={`${styles.badge} ${styles.info}`}>
              {item.conFachada.toLocaleString()} ({item.porcentajeFachada}%)
            </span>
          </div>
        ),
        isNumeric: true,
        sortKey: 'porcentajeFachada'
      },
      {
        header: 'Med. Act. / Ruta',
        accessor: (item) => (
          <div className={styles.dimensionPills}>
            <Tooltip
              content="Medidores actualizados en campo (estado_actualizacion = true)"
              themeColor="info"
              followCursor={false}
              position="top"
            >
              <span className={styles.neutralPill}>
                ⚙️ {item.medidoresActualizados.toLocaleString()}
              </span>
            </Tooltip>
            <Tooltip
              content="Acometidas con ubicación de ruta registrada"
              themeColor="info"
              followCursor={false}
              position="top"
            >
              <span className={styles.neutralPill}>
                🧭 {item.conUbicacionRuta.toLocaleString()}
              </span>
            </Tooltip>
          </div>
        )
      },
      {
        header: `Act. (${activePeriodLabel})`,
        accessor: (item) => {
          const count = isRangeMode
            ? (item.actualizadasEnRango ?? item.actualizadasEnFecha)
            : item.actualizadasEnFecha;
          return (
            <span
              className={`${styles.badge} ${count > 0 ? styles.success : styles.neutral}`}
            >
              +{count.toLocaleString()}
            </span>
          );
        },
        isNumeric: true,
        sortKey: isRangeMode ? 'actualizadasEnRango' : 'actualizadasEnFecha'
      },
      {
        header: 'Faltantes por Dimensión',
        accessor: (item) => (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {item.sinGeolocalizacion > 0 && (
              <Tooltip
                content="Falta Geolocalización. No está geolocalizada."
                themeColor="info"
                followCursor={false}
                position="top"
              >
                <span className={styles.missingBadge}>
                  📍 GPS: {item.sinGeolocalizacion}
                </span>
              </Tooltip>
            )}
            {item.sinPredio > 0 && (
              <Tooltip
                content="Falta información del predio. No está vinculado a un predio."
                themeColor="info"
                followCursor={false}
                position="top"
              >
                <span className={styles.missingBadge}>
                  🏢 Predio: {item.sinPredio}
                </span>
              </Tooltip>
            )}
            {item.sinCliente > 0 && (
              <Tooltip
                content="Falta Contacto Cliente (correo electrónico, teléfono o celular...)"
                themeColor="info"
                followCursor={false}
                position="top"
              >
                <span className={styles.missingBadge}>
                  👤 Cliente: {item.sinCliente}
                </span>
              </Tooltip>
            )}
            {item.sinGeolocalizacion === 0 &&
              item.sinPredio === 0 &&
              item.sinCliente === 0 && (
                <Tooltip
                  content="Todo al día"
                  themeColor="success"
                  followCursor={false}
                  position="top"
                >
                  <span className={styles.allCorrectBadge}>✓ Todo al día</span>
                </Tooltip>
              )}
          </div>
        )
      },
      {
        header: 'Progreso',
        accessor: (item) => {
          const pct = Number(item.porcentaje).toFixed(1);
          return (
            <ProgressBar
              value={Number(pct)}
              widthSize="md"
              color={getTrafficLightColor(Number(pct))}
            />
          );
        },
        isNumeric: true,
        sortKey: 'porcentaje'
      }
    ],
    [activePeriodLabel, isRangeMode]
  );

  const donutSlices = useMemo<DonutSlice[]>(() => {
    if (!data.distribucion) return [];
    return data.distribucion.map((item) => {
      let color = '#9ca3af';
      if (item.categoria.includes('Completado')) color = '#10b981';
      else if (item.categoria.includes('Cliente')) color = '#f59e0b';
      else if (item.categoria.includes('Predial')) color = '#3b82f6';
      else if (item.categoria.includes('Geolocalización')) color = '#8b5cf6';

      return {
        label: item.categoria,
        value: Number(item.cantidad),
        color
      };
    });
  }, [data.distribucion]);

  const missingDimensionsSummary = useMemo(() => {
    const sectors = data.porSectores ?? [];
    const sinGps = sectors.reduce(
      (sum, item) => sum + Number(item.sinGeolocalizacion ?? 0),
      0
    );
    const sinPredio = sectors.reduce(
      (sum, item) => sum + Number(item.sinPredio ?? 0),
      0
    );
    const sinCliente = sectors.reduce(
      (sum, item) => sum + Number(item.sinCliente ?? 0),
      0
    );
    const sinFachada = Number(data.coberturaFachadas?.sin_fachada ?? 0);
    const medidoresPendientes = Number(
      data.actualizacionMedidores?.pendientes ?? 0
    );
    const sinUbicacionRuta = Number(
      data.coberturaUbicacionRuta?.sin_ubicacion_ruta ?? 0
    );

    const rawSlices: DonutSlice[] = [
      { label: 'Sin Fachada', value: sinFachada, color: '#06b6d4' },
      {
        label: 'Medidores Pendientes',
        value: medidoresPendientes,
        color: '#f59e0b'
      },
      {
        label: 'Sin Ubicación Ruta',
        value: sinUbicacionRuta,
        color: '#3b82f6'
      },
      { label: 'Sin GPS', value: sinGps, color: '#8b5cf6' },
      { label: 'Sin Predio', value: sinPredio, color: '#ec4899' },
      { label: 'Sin Contacto Cliente', value: sinCliente, color: '#ef4444' }
    ].filter((slice) => slice.value > 0);

    const totalGaps = rawSlices.reduce((sum, slice) => sum + slice.value, 0);

    if (rawSlices.length === 0) {
      return {
        totalGaps: 0,
        slices: [
          { label: 'Sin brechas pendientes', value: 1, color: '#10b981' }
        ] as DonutSlice[]
      };
    }

    return {
      totalGaps,
      slices: rawSlices
    };
  }, [
    data.porSectores,
    data.coberturaFachadas,
    data.actualizacionMedidores,
    data.coberturaUbicacionRuta
  ]);

  const sortedZonas = useMemo(() => {
    return [...(data.porZonas ?? [])].sort((a, b) => {
      const pctA =
        Number(a.total) > 0
          ? (Number(a.completados) / Number(a.total)) * 100
          : 0;
      const pctB =
        Number(b.total) > 0
          ? (Number(b.completados) / Number(b.total)) * 100
          : 0;
      return pctB - pctA;
    });
  }, [data.porZonas]);

  const sortedSectores = useMemo(() => {
    return [...(data.porSectores ?? [])].sort(
      (a, b) => Number(b.porcentaje) - Number(a.porcentaje)
    );
  }, [data.porSectores]);

  const historyRangeTitle = data.avancePorFecha?.filtro
    ? `Histórico de Completados (${data.avancePorFecha.filtro.historicoInicio} → ${data.avancePorFecha.filtro.historicoFin})`
    : 'Histórico de Completados (30 días)';

  return (
    <div className={styles.tabContent}>
      {/* Filtro por Fecha (DateRangePicker), Sector y Zona + Export Excel */}
      <DashboardDateFilterBar
        appliedMeta={data.avancePorFecha?.filtro}
        availableSectors={availableSectors}
        availableZones={availableZones}
        isRefreshing={isRefreshing}
        onApplyFilter={onApplyDateFilter}
        onExportExcel={() => exportAdvanceDashboardToExcel(data)}
      />

      {/* Row 1: Core KPIs */}
      <section className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>
            <Layers size={18} /> Total de Acometidas
          </h3>
          <p className={styles.kpiValue}>
            {data.resumen.total_universo.toLocaleString()}
          </p>
          <p className={styles.kpiDescription}>
            Universo total en el alcance seleccionado
          </p>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeaderSplit}>
            <h3 className={styles.kpiTitle}>
              <Target size={18} /> Progreso Consolidado
            </h3>
            <ColorChip variant="soft" label="GPS + Cliente" color="yellow" size='xs' icon={<MdLocationOn size={14} />} />
          </div>
          <p className={`${styles.kpiValue} ${styles.accent}`}>
            {data.resumen.pct_progreso_total}%
          </p>
          <ProgressBar
            value={Number(data.resumen.pct_progreso_total)}
            color={getTrafficLightColor(Number(data.resumen.pct_progreso_total))}
          />
          <p className={styles.kpiDescription}>
            Completas: {totalCompletedConnections.toLocaleString()} de{' '}
            {data.resumen.total_universo.toLocaleString()} | Pendientes:{' '}
            {totalPendingConnections.toLocaleString()}
          </p>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeaderSplit}>
            <h3 className={styles.kpiTitle}>
              <CheckCircle2 size={18} />{' '}
              {isRangeMode
                ? 'Actualizadas en Rango'
                : `Actualizadas (${activePeriodLabel})`}
            </h3>
            <ColorChip variant="soft" label={activePeriodLabel} color="green" size='xs' icon={<Clock size={14} />} />
          </div>
          <p className={`${styles.kpiValue} ${styles.success}`}>
            +{updatedConnectionsInPeriod.toLocaleString()}
          </p>
          <p className={styles.kpiDescription}>
            {updatedConnectionsInPeriod.toLocaleString()} de{' '}
            {data.resumen.total_universo.toLocaleString()} acometidas
            {activeSnapshot
              ? ` · Tabla acometida: +${activeSnapshot.acometidas.toLocaleString()} · Completas: +${activeSnapshot.acometidasCompletas.toLocaleString()}`
              : ''}
          </p>
        </div>
      </section>

      {/* Row 2: Field Quality KPIs (Fachadas, Medidores, Ubicación de Ruta) */}
      <section className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiHeaderSplit}>
            <h3 className={styles.kpiTitle}>
              <Camera size={18} /> Cobertura de Fachadas
            </h3>
            <ColorChip variant="soft" label={`${data.coberturaFachadas.porcentaje_fachada}%`} color={getTrafficLightColor(Number(data.coberturaFachadas.porcentaje_fachada))} size='xs' />
          </div>
          <p className={`${styles.kpiValue} ${styles.accent}`}>
            {data.coberturaFachadas.con_fachada.toLocaleString()}
          </p>
          <ProgressBar
            value={Number(data.coberturaFachadas.porcentaje_fachada)}
            color={getTrafficLightColor(
              Number(data.coberturaFachadas.porcentaje_fachada)
            )}
          />
          <p className={styles.kpiDescription}>
            {activeSnapshot
              ? `${isRangeMode ? 'En rango' : 'En fecha'}: +${activeSnapshot.conFachadaActualizadas.toLocaleString()} | `
              : ''}
            Sin fachada: {data.coberturaFachadas.sin_fachada.toLocaleString()}
          </p>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeaderSplit}>
            <h3 className={styles.kpiTitle}>
              <Gauge size={18} /> Medidores Actualizados
            </h3>
            <ColorChip variant="soft" label={`${data.actualizacionMedidores.porcentaje_actualizados}%`} color={getTrafficLightColor(Number(data.actualizacionMedidores.porcentaje_actualizados))} size='xs' />
          </div>
          <p className={`${styles.kpiValue} ${styles.success}`}>
            {data.actualizacionMedidores.actualizados.toLocaleString()}
          </p>
          <ProgressBar
            value={Number(data.actualizacionMedidores.porcentaje_actualizados)}
            color={getTrafficLightColor(
              Number(data.actualizacionMedidores.porcentaje_actualizados)
            )}
          />
          <p className={styles.kpiDescription}>
            {isRangeMode ? 'En rango' : 'En fecha'}: +
            {updatedMetersInPeriod.toLocaleString()} | Pendientes:{' '}
            {data.actualizacionMedidores.pendientes.toLocaleString()}
          </p>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiHeaderSplit}>
            <h3 className={styles.kpiTitle}>
              <Navigation size={18} /> Ubicación de Ruta
            </h3>
            <ColorChip variant="soft" label={`${data.coberturaUbicacionRuta.porcentaje_ubicacion_ruta}%`} color={getTrafficLightColor(Number(data.coberturaUbicacionRuta.porcentaje_ubicacion_ruta))} size='xs' />
          </div>
          <p className={styles.kpiValue}>
            {data.coberturaUbicacionRuta.con_ubicacion_ruta.toLocaleString()}
          </p>
          <ProgressBar
            value={Number(
              data.coberturaUbicacionRuta.porcentaje_ubicacion_ruta
            )}
            color={getTrafficLightColor(
              Number(data.coberturaUbicacionRuta.porcentaje_ubicacion_ruta)
            )}
          />
          <p className={styles.kpiDescription}>
            Sin ubicación de ruta:{' '}
            {data.coberturaUbicacionRuta.sin_ubicacion_ruta.toLocaleString()}
          </p>
        </div>
      </section>

      {/* Avance detallado por fecha y por tabla */}
      {data.avancePorFecha && (
        <DashboardDateAdvanceSection avancePorFecha={data.avancePorFecha} />
      )}

      {/* Drill-down: Listado paginado de registros actualizados */}
      {data.avancePorFecha?.filtro && (
        <DashboardUpdatedRecordsSection
          appliedFilter={data.avancePorFecha.filtro}
          records={updatedRecords}
          isLoading={isLoadingRecords}
          error={recordsError}
          onFetchRecords={onFetchUpdatedRecords}
        />
      )}

      {/* Histórico de Completados (Full Width) */}
      <section className={styles.chartCard}>
        <h3 className={styles.chartTitle}>{historyRangeTitle}</h3>
        <div className={styles.chartContent}>
          <GradientAreaChart
            data={data.historico.map((h) => ({
              ...h,
              registros_completados: Number(h.registros_completados)
            }))}
            dataKeyX="fecha"
            dataKeyY="registros_completados"
            nameX="Fecha"
            nameY="Acometidas Actualizadas"
            startColor="#00aeffff"
            endColor="#3c149aff"
            showDots={true}
            tooltipFormatterOrComponent={(payload) =>
              `${payload.registros_completados} actualizadas`
            }
          />
        </div>
      </section>

      {/* Distribución de Estados + Brechas Pendientes por Dimensión (Same Row) */}
      <section className={styles.donutsRow}>
        <DonutChart
          title="Distribución de Estados"
          slices={donutSlices}
          centerLabel="Total"
          centerValue={data.resumen.total_universo.toLocaleString()}
          description="Estado de los registros"
        />

        <DonutChart
          title="Brechas Pendientes por Dimensión"
          slices={missingDimensionsSummary.slices}
          centerLabel="Pendientes"
          centerValue={missingDimensionsSummary.totalGaps.toLocaleString()}
          description="Faltantes de campo y catastro por completar"
        />
      </section>

      {/* Embudo de Calidad */}
      {data.embudo && data.embudo.length > 0 && (
        <section className={styles.funnelSection}>
          <div className={styles.chartCard} style={{ minHeight: 'auto' }}>
            <h3 className={styles.chartTitle}>
              Calidad y Completitud de Datos
            </h3>
            <p
              className={styles.sectionSubtitle}
              style={{ marginBottom: '1.25rem' }}
            >
              Flujo de decantación catastral y validación física de las
              conexiones.
            </p>
            <div className={styles.funnelContainer}>
              {data.embudo.map((step, idx) => {
                const firstStepTotal = data.embudo[0].total || 1;
                const percentOfTotal = (
                  (step.total / firstStepTotal) *
                  100
                ).toFixed(1);
                return (
                  <div key={idx} className={styles.funnelStepRow}>
                    <div className={styles.funnelStepLabel}>
                      <strong>{step.paso}</strong>
                      <span>{step.total.toLocaleString()} acometidas</span>
                    </div>
                    <div className={styles.funnelStepBarWrapper}>
                      <ProgressBar
                        value={Number(percentOfTotal)}
                        height="15px"
                        color={getTrafficLightColor(Number(percentOfTotal))}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Table: Zones */}
      <section className={styles.tableSection}>
        <h3 className={styles.chartTitle}>Actualización por Zona</h3>
        <Table
          data={sortedZonas}
          columns={zonasColumns}
          showColumnModal={false}
          showTotalRecords={false}
          showRowsPerPage={false}
          fullHeight={false}
        />
      </section>

      {/* Table: Sectores */}
      {data.porSectores && data.porSectores.length > 0 && (
        <section className={styles.tableSection}>
          <h3 className={styles.chartTitle}>Auditoría y Avance por Sector</h3>
          <p className={styles.sectionSubtitle} style={{ marginBottom: '1rem' }}>
            Detalle del avance catastral, fachadas, medidores actualizados,
            ubicación de ruta y faltantes por sector geográfico.
          </p>
          <Table
            data={sortedSectores}
            columns={sectoresColumns}
            showColumnModal={false}
            showTotalRecords={false}
            showRowsPerPage={false}
            fullHeight={false}
          />
        </section>
      )}
    </div>
  );
};
