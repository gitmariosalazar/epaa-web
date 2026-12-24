import React, { useMemo } from 'react';
import { Camera, Gauge, MapPin, Navigation, Users, Zap } from 'lucide-react';
import { GradientAreaChart } from '@/shared/presentation/components/Charts/GradientAreaChart';
import {
  DonutChart,
  type DonutSlice
} from '@/shared/presentation/components/Charts/DonutChart';
import type { DashboardAdvanceResponse } from '../../../domain/models/DashboardStats';
import styles from '../../pages/ConnectionsDashboardPage/ConnectionsDashboardPage.module.css';

interface DashboardGeneralTabProps {
  data: DashboardAdvanceResponse;
}

const CHART_PALETTE = [
  '#3b82f6',
  '#f59e0b',
  '#10b981',
  '#8b5cf6',
  '#ec4899',
  '#6366f1'
];

export const DashboardGeneralTab: React.FC<DashboardGeneralTabProps> = ({
  data
}) => {
  const tarifasSlices = useMemo<DonutSlice[]>(() => {
    return (data.distribucionTarifas ?? []).map((item, index) => ({
      label: item.tarifa || 'Sin Tarifa',
      value: Number(item.cantidad),
      color: CHART_PALETTE[index % CHART_PALETTE.length]
    }));
  }, [data.distribucionTarifas]);

  const tipoAcometidaSlices = useMemo<DonutSlice[]>(() => {
    return (data.distribucionTipoAcometida ?? []).map((item, index) => ({
      label: item.tipo.replace(/_/g, ' '),
      value: Number(item.cantidad),
      color: CHART_PALETTE[(index + 2) % CHART_PALETTE.length]
    }));
  }, [data.distribucionTipoAcometida]);

  const totalAlcantarillado = useMemo(() => {
    return (
      Number(data.coberturaAlcantarillado?.con_alcantarillado ?? 0) +
      Number(data.coberturaAlcantarillado?.sin_alcantarillado ?? 0)
    );
  }, [data.coberturaAlcantarillado]);

  const activeRatePct = useMemo(() => {
    const active = Number(data.estadoRed?.activas ?? 0);
    const inactive = Number(data.estadoRed?.inactivas ?? 0);
    return (active / (active + inactive || 1)) * 100;
  }, [data.estadoRed]);

  const meterCoveragePct = useMemo(() => {
    const withMeter = Number(data.coberturaMedidores?.con_medidor ?? 0);
    const withoutMeter = Number(data.coberturaMedidores?.sin_medidor ?? 0);
    return (withMeter / (withMeter + withoutMeter || 1)) * 100;
  }, [data.coberturaMedidores]);

  const seweragePct = useMemo(() => {
    const withSewerage = Number(
      data.coberturaAlcantarillado?.con_alcantarillado ?? 0
    );
    return (withSewerage / (totalAlcantarillado || 1)) * 100;
  }, [data.coberturaAlcantarillado, totalAlcantarillado]);

  return (
    <div className={styles.tabContent}>
      {/* General KPIs Row 1 */}
      <section className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>
            <Users size={18} /> Población Beneficiada
          </h3>
          <p className={styles.kpiValue}>
            {data.poblacionServida?.total_habitantes?.toLocaleString() || 0}
          </p>
          <span className={styles.kpiDescription}>
            Habitantes abastecidos estimados
          </span>
        </div>

        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>
            <Zap size={18} /> Red Operativa
          </h3>
          <div className={styles.progressMetricBlock}>
            <div className={styles.progressMetricRow}>
              <span>Activas vs Inactivas</span>
              <strong>
                {data.estadoRed?.activas?.toLocaleString() || 0} func.
              </strong>
            </div>
            <div className={styles.barTrackDanger}>
              <div
                className={styles.barFillCyan}
                style={{ width: `${activeRatePct}%` }}
              />
            </div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>Cobertura Medidores Físicos</h3>
          <div className={styles.progressMetricBlock}>
            <div className={styles.progressMetricRow}>
              <span>Acometidas con medidor real</span>
              <strong>{meterCoveragePct.toFixed(1)}%</strong>
            </div>
            <div className={styles.barTrackWarning}>
              <div
                className={styles.barFillSuccess}
                style={{ width: `${meterCoveragePct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* General KPIs Row 2 */}
      <section className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>Cobertura Alcantarillado</h3>
          <div className={styles.progressMetricBlock}>
            <div className={styles.progressMetricRow}>
              <span>Con servicio</span>
              <strong>{seweragePct.toFixed(1)}%</strong>
            </div>
            <div className={styles.barTrackMuted}>
              <div
                className={styles.barFillSuccess}
                style={{ width: `${seweragePct}%` }}
              />
            </div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>
            <MapPin size={16} /> Precisión GPS Promedio
          </h3>
          <p
            className={`${styles.kpiValue} ${styles.accent}`}
            style={{ color: '#8b5cf6' }}
          >
            {data.calidadGps?.precision_promedio || 0}m
          </p>
        </div>

        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>Nuevas Inst. (Año Act.)</h3>
          <p className={styles.kpiValue}>
            {(data.instalacionesRecientesCoords?.length || 0) > 99
              ? '100+'
              : data.instalacionesRecientesCoords?.length || 0}
          </p>
          <span className={styles.kpiDescription}>Mapeables en GIS</span>
        </div>
      </section>

      {/* General KPIs Row 3: Field Digitalization Coverage */}
      <section className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>
            <Camera size={16} /> Fachadas Registradas
          </h3>
          <div className={styles.progressMetricBlock}>
            <div className={styles.progressMetricRow}>
              <span>
                {data.coberturaFachadas.con_fachada.toLocaleString()} con
                fachada
              </span>
              <strong>{data.coberturaFachadas.porcentaje_fachada}%</strong>
            </div>
            <div className={styles.barTrackMuted}>
              <div
                className={styles.barFillCyan}
                style={{
                  width: `${data.coberturaFachadas.porcentaje_fachada}%`
                }}
              />
            </div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>
            <Gauge size={16} /> Medidores Actualizados
          </h3>
          <div className={styles.progressMetricBlock}>
            <div className={styles.progressMetricRow}>
              <span>
                {data.actualizacionMedidores.actualizados.toLocaleString()}{' '}
                actualizados
              </span>
              <strong>
                {data.actualizacionMedidores.porcentaje_actualizados}%
              </strong>
            </div>
            <div className={styles.barTrackMuted}>
              <div
                className={styles.barFillSuccess}
                style={{
                  width: `${data.actualizacionMedidores.porcentaje_actualizados}%`
                }}
              />
            </div>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <h3 className={styles.kpiTitle}>
            <Navigation size={16} /> Ubicación de Ruta
          </h3>
          <div className={styles.progressMetricBlock}>
            <div className={styles.progressMetricRow}>
              <span>
                {data.coberturaUbicacionRuta.con_ubicacion_ruta.toLocaleString()}{' '}
                en ruta
              </span>
              <strong>
                {data.coberturaUbicacionRuta.porcentaje_ubicacion_ruta}%
              </strong>
            </div>
            <div className={styles.barTrackMuted}>
              <div
                className={styles.barFillCyan}
                style={{
                  width: `${data.coberturaUbicacionRuta.porcentaje_ubicacion_ruta}%`
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Growth Curve (Full Width) */}
      <section className={styles.chartCard}>
        <h3 className={styles.chartTitle}>
          Curva de Crecimiento (Acometidas en últimos 12 meses)
        </h3>
        <div className={styles.chartContent}>
          <GradientAreaChart
            data={(data.curvaCrecimiento || []).map((h) => ({
              ...h,
              nuevas_acometidas: Number(h.nuevas_acometidas)
            }))}
            dataKeyX="mes"
            dataKeyY="nuevas_acometidas"
            nameX="Mes"
            nameY="Instalaciones Nuevas"
            startColor="#10b981"
            endColor="#f59e0b"
            showDots={true}
            tooltipFormatterOrComponent={(payload) =>
              `${payload.nuevas_acometidas} instalaciones`
            }
          />
        </div>
      </section>

      {/* Tariffs + Connection Type Distributions (Same Row) */}
      <section className={styles.donutsRow}>
        <DonutChart
          title="Distribución por Tarifas"
          slices={tarifasSlices}
          centerLabel="Tarifas"
          centerValue={tarifasSlices.length.toString()}
          description="Clasificación comercial"
        />

        {tipoAcometidaSlices.length > 0 && (
          <DonutChart
            title="Distribución por Tipo de Acometida"
            slices={tipoAcometidaSlices}
            centerLabel="Tipos"
            centerValue={tipoAcometidaSlices.length.toString()}
            description="Clasificación operativa de acometidas"
          />
        )}
      </section>
    </div>
  );
};
