import React, { useMemo } from 'react';
import {
  Building2,
  CalendarClock,
  Camera,
  Gauge,
  Home,
  Layers,
  MapPin,
  UserCheck
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Table,
  type Column
} from '@/shared/presentation/components/Table/Table';
import type { DashboardDateAdvanceStats } from '../../../domain/models/DashboardStats';
import styles from '../../pages/ConnectionsDashboardPage/ConnectionsDashboardPage.module.css';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { getTrafficLightColor } from '@/shared/presentation/utils/colors/traffic-lights.colors';
import { Divider } from '@/shared/presentation/components/divider/Divider';

interface DashboardDateAdvanceSectionProps {
  avancePorFecha: DashboardDateAdvanceStats;
}

interface TableSummaryRow {
  tabla: string;
  descripcion: string;
  total: number;
  actualizadosEnFecha: number;
  nuevosEnPeriodo: number;
  modificadosEnPeriodo: number;
  actualizadosEnRango: number;
  ultimaActualizacion: string | null;
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return 'Sin registros';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString('es-EC', {
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

export const DashboardDateAdvanceSection: React.FC<
  DashboardDateAdvanceSectionProps
> = ({ avancePorFecha }) => {
  const { filtro, enFecha, enRango, porTabla, serieDiaria } = avancePorFecha;

  const isRangeMode = filtro.fechaInicio !== filtro.fechaFin;
  const activeSnapshot = isRangeMode ? enRango : enFecha;
  const periodDescriptor = isRangeMode
    ? `${filtro.fechaInicio} al ${filtro.fechaFin}`
    : filtro.fechaReferencia;

  const tableRows = useMemo<TableSummaryRow[]>(
    () => [
      {
        tabla: 'Acometida',
        descripcion: 'Conexiones y datos técnicos / fachada / medidor',
        total: porTabla.acometida.total,
        actualizadosEnFecha: porTabla.acometida.actualizadosEnFecha,
        nuevosEnPeriodo: isRangeMode
          ? porTabla.acometida.nuevosEnRango
          : porTabla.acometida.nuevosEnFecha,
        modificadosEnPeriodo: isRangeMode
          ? porTabla.acometida.modificadosEnRango
          : porTabla.acometida.modificadosEnFecha,
        actualizadosEnRango: porTabla.acometida.actualizadosEnRango,
        ultimaActualizacion: porTabla.acometida.ultimaActualizacion
      },
      {
        tabla: 'Ciudadano',
        descripcion: 'Personas Naturales / CI',
        total: porTabla.ciudadano.total,
        actualizadosEnFecha: porTabla.ciudadano.actualizadosEnFecha,
        nuevosEnPeriodo: isRangeMode
          ? porTabla.ciudadano.nuevosEnRango
          : porTabla.ciudadano.nuevosEnFecha,
        modificadosEnPeriodo: isRangeMode
          ? porTabla.ciudadano.modificadosEnRango
          : porTabla.ciudadano.modificadosEnFecha,
        actualizadosEnRango: porTabla.ciudadano.actualizadosEnRango,
        ultimaActualizacion: porTabla.ciudadano.ultimaActualizacion
      },
      {
        tabla: 'Empresa',
        descripcion: 'Personas jurídicas / RUC',
        total: porTabla.empresa.total,
        actualizadosEnFecha: porTabla.empresa.actualizadosEnFecha,
        nuevosEnPeriodo: isRangeMode
          ? porTabla.empresa.nuevosEnRango
          : porTabla.empresa.nuevosEnFecha,
        modificadosEnPeriodo: isRangeMode
          ? porTabla.empresa.modificadosEnRango
          : porTabla.empresa.modificadosEnFecha,
        actualizadosEnRango: porTabla.empresa.actualizadosEnRango,
        ultimaActualizacion: porTabla.empresa.ultimaActualizacion
      },
      {
        tabla: 'Predio',
        descripcion: 'Fichas prediales y claves catastrales',
        total: porTabla.predio.total,
        actualizadosEnFecha: porTabla.predio.actualizadosEnFecha,
        nuevosEnPeriodo: isRangeMode
          ? porTabla.predio.nuevosEnRango
          : porTabla.predio.nuevosEnFecha,
        modificadosEnPeriodo: isRangeMode
          ? porTabla.predio.modificadosEnRango
          : porTabla.predio.modificadosEnFecha,
        actualizadosEnRango: porTabla.predio.actualizadosEnRango,
        ultimaActualizacion: porTabla.predio.ultimaActualizacion
      }
    ],
    [porTabla, isRangeMode]
  );

  const tableColumns = useMemo<Column<TableSummaryRow>[]>(
    () => [
      {
        header: 'Tabla / Entidad',
        accessor: (row) => (
          <div className={styles.entityCell}>
            <strong>{row.tabla}</strong>
            <span>{row.descripcion}</span>
          </div>
        )
      },
      {
        header: 'Universo Total',
        accessor: (row) => row.total.toLocaleString(),
        isNumeric: true
      },
      {
        header: `En Fecha (${filtro.fechaReferencia})`,
        accessor: (row) => (
          <span
            className={`${styles.badge} ${row.actualizadosEnFecha > 0 ? styles.success : styles.neutral}`}
          >
            +{row.actualizadosEnFecha.toLocaleString()}
          </span>
        ),
        isNumeric: true
      },
      {
        header: 'Nuevos / Editados',
        accessor: (row) => (
          <div className={styles.dimensionPills}>
            <span className={`${styles.badge} ${styles.info}`}>
              +{row.nuevosEnPeriodo.toLocaleString()} nuevos
            </span>
            <span className={`${styles.badge} ${styles.success}`}>
              {row.modificadosEnPeriodo.toLocaleString()} editados
            </span>
          </div>
        )
      },
      {
        header: isRangeMode
          ? `En Rango (${filtro.fechaInicio} → ${filtro.fechaFin})`
          : 'Total del Día',
        accessor: (row) => (
          <span
            className={`${styles.badge} ${row.actualizadosEnRango > 0 ? styles.info : styles.neutral}`}
          >
            +{row.actualizadosEnRango.toLocaleString()}
          </span>
        ),
        isNumeric: true
      },
      {
        header: 'Última Modificación',
        accessor: (row) => formatDateTime(row.ultimaActualizacion)
      }
    ],
    [filtro.fechaInicio, filtro.fechaFin, filtro.fechaReferencia, isRangeMode]
  );

  return (
    <section className={styles.dateAdvanceWrapper}>
      <Divider thickness='thin' variant='dashed' />
      <div className={styles.sectionHeaderRow}>
        <div>
          <h3 className={styles.chartTitle} style={{ margin: 0 }}>
            Avance de Actualizaciones por Tabla ({periodDescriptor})
          </h3>
          <p className={styles.sectionSubtitle}>
            Registros creados y modificados en acometida, ciudadano, empresa y
            predio, más fachadas, medidores y geolocalizaciones.
          </p>
        </div>
        <ColorChip variant="soft" label={`Total actualizado: +${activeSnapshot.totalRegistrosActualizados.toLocaleString()}`} color={getTrafficLightColor(Number(activeSnapshot.totalRegistrosActualizados))} size='xs' icon={<CalendarClock size={15} />} />
      </div>

      {/* Mini KPI Grid by Entity / Dimension */}
      <div className={styles.miniKpiGrid}>
        <div className={styles.miniKpiCard}>
          <span className={styles.miniKpiLabel}>
            <Layers size={15} /> Acometidas
          </span>
          <strong className={styles.miniKpiValue}>
            +{activeSnapshot.acometidas.toLocaleString()}
          </strong>
          <span className={styles.miniKpiMeta}>
            Nuevos: {activeSnapshot.desgloseOperacion.acometida.nuevos} | Edit.:{' '}
            {activeSnapshot.desgloseOperacion.acometida.modificados}
          </span>
        </div>

        <div className={styles.miniKpiCard}>
          <span className={styles.miniKpiLabel}>
            <UserCheck size={15} /> Personas Naturales
          </span>
          <strong className={styles.miniKpiValue}>
            +{activeSnapshot.ciudadanos.toLocaleString()}
          </strong>
          <span className={styles.miniKpiMeta}>
            Nuevos: {activeSnapshot.desgloseOperacion.ciudadano.nuevos} | Edit.:{' '}
            {activeSnapshot.desgloseOperacion.ciudadano.modificados}
          </span>
        </div>

        <div className={styles.miniKpiCard}>
          <span className={styles.miniKpiLabel}>
            <Building2 size={15} /> Personas Jurídicas
          </span>
          <strong className={styles.miniKpiValue}>
            +{activeSnapshot.empresas.toLocaleString()}
          </strong>
          <span className={styles.miniKpiMeta}>
            Nuevos: {activeSnapshot.desgloseOperacion.empresa.nuevos} | Edit.:{' '}
            {activeSnapshot.desgloseOperacion.empresa.modificados}
          </span>
        </div>

        <div className={styles.miniKpiCard}>
          <span className={styles.miniKpiLabel}>
            <Home size={15} /> Predios
          </span>
          <strong className={styles.miniKpiValue}>
            +{activeSnapshot.predios.toLocaleString()}
          </strong>
          <span className={styles.miniKpiMeta}>
            Nuevos: {activeSnapshot.desgloseOperacion.predio.nuevos} | Edit.:{' '}
            {activeSnapshot.desgloseOperacion.predio.modificados}
          </span>
        </div>

        <div className={styles.miniKpiCard}>
          <span className={styles.miniKpiLabel}>
            <Camera size={15} /> Con Fachada
          </span>
          <strong className={`${styles.miniKpiValue} ${styles.accentText}`}>
            +{activeSnapshot.conFachadaActualizadas.toLocaleString()}
          </strong>
          <span className={styles.miniKpiMeta}>Actualizadas con foto</span>
        </div>

        <div className={styles.miniKpiCard}>
          <span className={styles.miniKpiLabel}>
            <Gauge size={15} /> Medidores Act.
          </span>
          <strong className={`${styles.miniKpiValue} ${styles.successText}`}>
            +{activeSnapshot.medidoresActualizados.toLocaleString()}
          </strong>
          <span className={styles.miniKpiMeta}>
            <MapPin size={12} style={{ display: 'inline' }} /> GPS:{' '}
            {activeSnapshot.geolocalizaciones.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Daily Multi-Table Series Chart */}
      <div className={styles.chartCard} style={{ minHeight: '360px' }}>
        <h4 className={styles.chartTitle}>
          Serie Diaria de Actualizaciones por Entidad ({filtro.historicoInicio}{' '}
          → {filtro.historicoFin})
        </h4>
        {serieDiaria.length === 0 ? (
          <div className={styles.emptyChartState}>
            No se registran actualizaciones de tablas en el período
            seleccionado.
          </div>
        ) : (
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={serieDiaria}
                margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border-color)"
                />
                <XAxis
                  dataKey="fecha"
                  stroke="var(--text-secondary)"
                  fontSize={12}
                />
                <YAxis stroke="var(--text-secondary)" fontSize={12} />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface, #111827)',
                    borderColor: 'var(--border-color, rgba(255,255,255,0.1))',
                    borderRadius: 8,
                    fontSize: '0.8rem'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
                <Bar
                  dataKey="acometidas"
                  name="Acometidas"
                  stackId="tables"
                  fill="#00aeff"
                />
                <Bar
                  dataKey="ciudadanos"
                  name="Personas Naturales"
                  stackId="tables"
                  fill="#10b981"
                />
                <Bar
                  dataKey="empresas"
                  name="Personas Jurídicas"
                  stackId="tables"
                  fill="#f59e0b"
                />
                <Bar
                  dataKey="predios"
                  name="Predios"
                  stackId="tables"
                  fill="#8b5cf6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Per-table Summary Table */}
      <div className={styles.tableSection}>
        <h4 className={styles.chartTitle}>Detalle Consolidado por Tabla</h4>
        <Table
          data={tableRows}
          columns={tableColumns}
          showColumnModal={false}
          showTotalRecords={false}
          showRowsPerPage={false}
          fullHeight={false}
        />
      </div>
    </section>
  );
};
