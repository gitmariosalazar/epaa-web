import React, { useMemo } from 'react';
import '../../../../trash/presentation/styles/TrashRateDashboard.css';
import '../../styles/payments/GeneralCollectionDashboards.css';
import '../../styles/payments/PaymentsTable.css';
import '@/shared/presentation/components/Charts/Charts.css';
import {
  CheckCircle,
  AlertTriangle,
  FileText,
  Droplets,
  Trash2,
  Percent,
  Landmark
} from 'lucide-react';
import { IoInformationCircleOutline } from 'react-icons/io5';
import type { FacilitoDailyGroupedReport } from '../../../domain/models/RedFacilito';
import { KPICard } from '@/shared/presentation/components/Card/KPICard';
import {
  DonutChart,
  type DonutSlice
} from '@/shared/presentation/components/Charts/DonutChart';
import {
  VerticalBarChart,
  type BarItem
} from '@/shared/presentation/components/Charts/VerticalBarChart';
import {
  Table,
  type Column
} from '@/shared/presentation/components/Table/Table';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import { useTablePdfExport } from '@/shared/presentation/hooks/useTablePdfExport';
import { CHART_COLORS } from '@/shared/presentation/utils/colors/charts.colors';
import { chartColorService } from '@/shared/presentation/utils/colors/ChartColorManager';
import {
  getColorIncomeStatus,
  getLabelIncomeStatus,
  type TypeIncomeStatus
} from '@/shared/utils/IncomeStatus';
import type { RedFacilitoSortConfig } from '../../hooks/red-facilito/useRedFacilitoViewModel';

interface RedFacilitoDashboardProps {
  data: FacilitoDailyGroupedReport[];
  selectedDate: string;
  isLoading: boolean;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  sortConfig?: RedFacilitoSortConfig | null;
}

const fmtNum = (n: number): string => Number(n || 0).toLocaleString('es-EC');

export const RedFacilitoDashboard: React.FC<RedFacilitoDashboardProps> = ({
  data,
  selectedDate,
  isLoading,
  onSort,
  sortConfig
}) => {
  const totals = useMemo(() => {
    const titleValue = data.reduce((s, r) => s + Number(r.titleValue || 0), 0);
    const thirdPartyValue = data.reduce(
      (s, r) => s + Number(r.thirdPartyValue || 0),
      0
    );
    const surchargeValue = data.reduce(
      (s, r) => s + Number(r.surchargeValue || 0),
      0
    );
    const interestValue = data.reduce(
      (s, r) => s + Number(r.interestValue || 0),
      0
    );
    const trashRateValue = data.reduce(
      (s, r) => s + Number(r.trashRateValue || 0),
      0
    );
    const discountTrashRateValue = data.reduce(
      (s, r) => s + Number(r.discountTrashRateValue || 0),
      0
    );
    const totalValue = data.reduce((s, r) => s + Number(r.totalValue || 0), 0);
    const detailValue = data.reduce(
      (s, r) => s + Number(r.detailValue || 0),
      0
    );
    const recordCount = data.reduce(
      (s, r) => s + Number(r.recordCount || 0),
      0
    );
    const difference = data.reduce((s, r) => s + Number(r.difference || 0), 0);
    const hasDifferences = data.some((r) => r.validate !== 'OK');

    return {
      titleValue,
      thirdPartyValue,
      surchargeValue,
      interestValue,
      trashRateValue,
      discountTrashRateValue,
      totalValue,
      detailValue,
      recordCount,
      difference,
      hasDifferences
    };
  }, [data]);

  const donutSlices: DonutSlice[] = useMemo(() => {
    const slices: DonutSlice[] = [
      {
        label: 'Valor Agua (EPAA-AA)',
        value: totals.titleValue,
        color: chartColorService.getColorByName('blue'),
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Tasa de Basura',
        value: totals.trashRateValue,
        color: chartColorService.getColorByName('green'),
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Recargos',
        value: totals.surchargeValue,
        color: chartColorService.getColorByName('amber'),
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Intereses',
        value: totals.interestValue,
        color: chartColorService.getColorByName('purple'),
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Terceros',
        value: totals.thirdPartyValue,
        color: chartColorService.getColorByName('cyan'),
        fmt: (n: number) => CurrencyFormatter.format(n)
      }
    ];
    return slices.filter((slice) => slice.value > 0);
  }, [totals]);

  const barItems: BarItem[] = useMemo(
    () => [
      {
        label: 'Valor Agua EPAA-AA',
        name: 'Valor Agua EPAA-AA',
        value: totals.titleValue,
        color: CHART_COLORS[0],
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Tasa Basura',
        name: 'Tasa Basura',
        value: totals.trashRateValue,
        color: CHART_COLORS[1],
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Recargos',
        name: 'Recargos',
        value: totals.surchargeValue,
        color: CHART_COLORS[2],
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Intereses',
        name: 'Intereses',
        value: totals.interestValue,
        color: CHART_COLORS[3],
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      {
        label: 'Desc. TB',
        name: 'Desc. TB',
        value: totals.discountTrashRateValue,
        color: CHART_COLORS[4],
        fmt: (n: number) => CurrencyFormatter.format(n)
      },
      /*
      {
        label: 'Detalle Valor',
        name: 'Detalle Valor',
        value: totals.detailValue,
        color: CHART_COLORS[5],
        fmt: (n: number) => CurrencyFormatter.format(n)
      }
      */
    ],
    [totals]
  );

  const columns: Column<FacilitoDailyGroupedReport>[] = useMemo(
    () => [
      {
        header: 'Fecha Cierre',
        accessor: 'date',
        sortable: true,
        id: 'date'
      },
      {
        header: 'Cobrador',
        accessor: 'collector',
        sortable: true,
        id: 'collector',
        isColumnVisible: false
      },
      {
        header: 'Título',
        accessor: 'titleCode',
        sortable: true,
        id: 'titleCode'
      },
      {
        header: 'Forma Pago',
        accessor: 'paymentMethod',
        sortable: true,
        id: 'paymentMethod',
        isColumnVisible: false
      },
      {
        header: 'Estado',
        accessor: (item) => (
          <ColorChip
            label={getLabelIncomeStatus(item.status as TypeIncomeStatus)}
            status={getColorIncomeStatus(item.status as TypeIncomeStatus)}
            variant="soft"
            size="xs"
          />
        ),
        sortKey: 'status',
        sortable: true,
        id: 'status'
      },
      {
        header: 'Facturas',
        accessor: (item) => fmtNum(item.recordCount),
        sortKey: 'recordCount',
        sortable: true,
        isNumeric: true,
        id: 'recordCount'
      },
      {
        header: 'Valor EPAA',
        accessor: (item) => CurrencyFormatter.format(item.titleValue),
        sortKey: 'titleValue',
        sortable: true,
        isNumeric: true,
        id: 'titleValue'
      },
      {
        header: 'Terceros',
        accessor: (item) => CurrencyFormatter.format(item.thirdPartyValue),
        sortKey: 'thirdPartyValue',
        sortable: true,
        isNumeric: true,
        id: 'thirdPartyValue'
      },
      {
        header: 'Recargo',
        accessor: (item) => CurrencyFormatter.format(item.surchargeValue),
        sortKey: 'surchargeValue',
        sortable: true,
        isNumeric: true,
        id: 'surchargeValue'
      },
      {
        header: 'Intereses',
        accessor: (item) => CurrencyFormatter.format(item.interestValue ?? 0),
        sortKey: 'interestValue',
        sortable: true,
        isNumeric: true,
        id: 'interestValue'
      },
      {
        header: 'Tasa Basura',
        accessor: (item) => CurrencyFormatter.format(item.trashRateValue),
        sortKey: 'trashRateValue',
        sortable: true,
        isNumeric: true,
        id: 'trashRateValue'
      },
      {
        header: 'Desc. TB',
        accessor: (item) =>
          CurrencyFormatter.format(item.discountTrashRateValue),
        sortKey: 'discountTrashRateValue',
        sortable: true,
        isNumeric: true,
        id: 'discountTrashRateValue',
        isColumnVisible: false
      },
      {
        header: 'Detalle Valor',
        accessor: (item) => CurrencyFormatter.format(item.detailValue),
        sortKey: 'detailValue',
        sortable: true,
        isNumeric: true,
        id: 'detailValue',
        isColumnVisible: false
      },
      {
        header: 'Total',
        accessor: (item) => CurrencyFormatter.format(item.totalValue),
        sortKey: 'totalValue',
        sortable: true,
        isNumeric: true,
        id: 'totalValue'
      },
      {
        header: 'Validación',
        accessor: (item) => (
          <ColorChip
            label={item.validate}
            status={item.validate === 'OK' ? 'success' : 'error'}
            variant="soft"
            size="xs"
            withDot
          />
        ),
        sortKey: 'validate',
        sortable: true,
        id: 'validate',
        isColumnVisible: false
      },
      {
        header: 'Diferencia',
        accessor: (item) => CurrencyFormatter.format(item.difference),
        sortKey: 'difference',
        sortable: true,
        isNumeric: true,
        id: 'difference',
        isColumnVisible: false
      }
    ],
    []
  );

  const totalRows = useMemo(
    () => [
      {
        label: 'TOTAL FACTURAS',
        value: fmtNum(totals.recordCount),
        columnId: 'recordCount'
      },
      {
        label: 'TOTAL VALOR EPAA',
        value: CurrencyFormatter.format(totals.titleValue),
        columnId: 'titleValue'
      },
      {
        label: 'TOTAL TERCEROS',
        value: CurrencyFormatter.format(totals.thirdPartyValue),
        columnId: 'thirdPartyValue'
      },
      {
        label: 'TOTAL RECARGO',
        value: CurrencyFormatter.format(totals.surchargeValue),
        columnId: 'surchargeValue'
      },
      {
        label: 'TOTAL INTERESES',
        value: CurrencyFormatter.format(totals.interestValue),
        columnId: 'interestValue'
      },
      {
        label: 'TOTAL TASA BASURA',
        value: CurrencyFormatter.format(totals.trashRateValue),
        columnId: 'trashRateValue'
      },
      {
        label: 'TOTAL DESC. TB',
        value: CurrencyFormatter.format(totals.discountTrashRateValue),
        columnId: 'discountTrashRateValue'
      },
      {
        label: 'TOTAL DETALLE VALOR',
        value: CurrencyFormatter.format(totals.detailValue),
        columnId: 'detailValue'
      },
      {
        label: 'TOTAL RECAUDADO',
        value: CurrencyFormatter.format(totals.totalValue),
        highlight: true,
        columnId: 'totalValue'
      },
      {
        label: 'TOTAL DIFERENCIA',
        value: CurrencyFormatter.format(totals.difference),
        columnId: 'difference'
      }
    ],
    [totals]
  );

  const pdfAvailableColumns = useMemo(
    () =>
      columns.map((c) => ({
        id: c.id ?? (typeof c.accessor === 'string' ? c.accessor : c.header),
        label: c.header,
        isDefault: c.isColumnVisible !== false
      })),
    [columns]
  );

  const { setShowPdfPreview, PdfPreviewModal } =
    useTablePdfExport<FacilitoDailyGroupedReport>({
      data,
      availableColumns: pdfAvailableColumns,
      reportTitle: 'RED FACILITO - RESUMEN DIARIO AGRUPADO',
      reportDescription: `Corte de caja 16:00 a 16:00 para la fecha ${selectedDate}`,
      labelsHorizontal: {
        'Fecha de Cierre': selectedDate,
        'Corte de Caja': '16:00 día anterior a 15:59:59',
        'Fecha de Exportación': `${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`
      },
      totalRows,
      mapRowData: (item, selectedCols) => {
        const rowMap: Record<string, string> = {
          date: item.date,
          collector: item.collector,
          titleCode: item.titleCode,
          paymentMethod: item.paymentMethod,
          status: item.status,
          recordCount: String(item.recordCount),
          titleValue: CurrencyFormatter.format(item.titleValue),
          thirdPartyValue: CurrencyFormatter.format(item.thirdPartyValue),
          surchargeValue: CurrencyFormatter.format(item.surchargeValue),
          interestValue: CurrencyFormatter.format(item.interestValue ?? 0),
          trashRateValue: CurrencyFormatter.format(item.trashRateValue),
          discountTrashRateValue: CurrencyFormatter.format(
            item.discountTrashRateValue
          ),
          detailValue: CurrencyFormatter.format(item.detailValue),
          totalValue: CurrencyFormatter.format(item.totalValue),
          validate: item.validate,
          difference: CurrencyFormatter.format(item.difference)
        };
        return selectedCols.map((col) => rowMap[col.id] ?? '-');
      }
    });

  if (isLoading) return null;

  if (data.length === 0) {
    return (
      <EmptyState
        message="Sin recaudación de Red Facilito"
        description={`No se encontraron registros para el cierre del ${selectedDate} (corte 16:00 día anterior a 15:59:59).`}
        icon={IoInformationCircleOutline}
        variant="info"
      />
    );
  }

  return (
    <div className="trash-dashboard dashboard-trash-section">
      <div className="trash-kpi-semantic-row">
        <div className="trash-kpi-metrics-grid trash-kpi-metrics-grid-auto">
          <KPICard
            label="Total Recaudado"
            value={CurrencyFormatter.format(totals.totalValue)}
            icon={<Landmark size={16} />}
            color="green"
            valueColor="green"
            description={`Cierre ${selectedDate} (16:00–16:00)`}
          />
          <KPICard
            label="Facturas Cobradas"
            value={fmtNum(totals.recordCount)}
            icon={<FileText size={16} />}
            color="blue"
            description={`${data.length} grupo(s) registrados`}
          />
          <KPICard
            label="Valor Agua (EPAA-AA)"
            value={CurrencyFormatter.format(totals.titleValue)}
            icon={<Droplets size={16} />}
            color="purple"
            description="Consumo y rubros de título"
          />
          <KPICard
            label="Tasa de Basura"
            value={CurrencyFormatter.format(totals.trashRateValue)}
            icon={<Trash2 size={16} />}
            color="cyan"
            description={
              totals.discountTrashRateValue > 0
                ? `Desc. TB: ${CurrencyFormatter.format(totals.discountTrashRateValue)}`
                : 'Sin descuentos aplicados'
            }
          />
          <KPICard
            label="Recargos e Intereses"
            value={CurrencyFormatter.format(
              totals.surchargeValue + totals.interestValue
            )}
            icon={<Percent size={16} />}
            color="amber"
            description={`Recargo: ${CurrencyFormatter.format(totals.surchargeValue)} | Int.: ${CurrencyFormatter.format(totals.interestValue)}`}
          />
          <KPICard
            label="Validación vs Valor"
            value={totals.hasDifferences ? 'DIFERENCIA' : 'OK'}
            icon={
              totals.hasDifferences ? (
                <AlertTriangle size={16} />
              ) : (
                <CheckCircle size={16} />
              )
            }
            color={totals.hasDifferences ? 'red' : 'green'}
            valueColor={totals.hasDifferences ? 'red' : 'green'}
            description={`Detalle: ${CurrencyFormatter.format(totals.detailValue)} | Dif.: ${CurrencyFormatter.format(totals.difference)}`}
          />
        </div>
      </div>

      <div className="trash-dashboard-charts-grid">
        <DonutChart
          title="Distribución de Recaudación"
          slices={donutSlices}
          centerLabel="Total Recaudado"
          centerValue={CurrencyFormatter.format(totals.totalValue)}
          icon={<Landmark size={16} />}
          label="Fecha de Cierre"
          value={selectedDate}
          description="Participación por concepto en el cierre Red Facilito"
        />
        <VerticalBarChart
          title="Desglose por Concepto"
          items={barItems}
          icon={<CheckCircle size={16} />}
          label="Facturas"
          value={fmtNum(totals.recordCount)}
          description="Comparativo de montos recaudados y detalle en tabla Valor"
        />
      </div>

      <div className="payments-table-wrapper">
        <Table
          data={data}
          columns={columns}
          isLoading={false}
          pagination
          pageSize={15}
          onSort={onSort}
          sortConfig={sortConfig}
          totalRows={totalRows}
          width="100"
          onExportPdf={() => setShowPdfPreview(true)}
          emptyState={
            <EmptyState
              message="No se encontraron registros"
              description="No hay registros agrupados de Red Facilito para esta fecha."
              icon={IoInformationCircleOutline}
              variant="info"
            />
          }
        />
        {PdfPreviewModal}
      </div>
    </div>
  );
};
