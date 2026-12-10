import React, { useMemo } from 'react';
import '../../styles/payments/PaymentsTable.css';
import { IoInformationCircleOutline } from 'react-icons/io5';
import {
  Table,
  type Column
} from '@/shared/presentation/components/Table/Table';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import {
  getColorIncomeStatus,
  getLabelIncomeStatus,
  type TypeIncomeStatus
} from '@/shared/utils/IncomeStatus';
import type { FacilitoDailyCollectionDetail } from '../../../domain/models/RedFacilito';
import type { RedFacilitoSortConfig } from '../../hooks/red-facilito/useRedFacilitoViewModel';

interface RedFacilitoDetailTableProps {
  data: FacilitoDailyCollectionDetail[];
  isLoading: boolean;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  sortConfig?: RedFacilitoSortConfig | null;
  onExportPdf?: () => void;
}

export const RedFacilitoDetailTable: React.FC<RedFacilitoDetailTableProps> = ({
  data,
  isLoading,
  onSort,
  sortConfig,
  onExportPdf
}) => {
  const columns: Column<FacilitoDailyCollectionDetail>[] = useMemo(
    () => [
      {
        header: 'Fecha / Hora Pago',
        accessor: 'paymentDatetime',
        sortable: true,
        id: 'paymentDatetime'
      },
      {
        header: 'Cod. Ingreso',
        accessor: (item) => String(item.incomeCode),
        sortKey: 'incomeCode',
        sortable: true,
        isNumeric: true,
        id: 'incomeCode'
      },
      {
        header: 'Cédula / RUC',
        accessor: (item) => String(item.clientId ?? '-'),
        sortKey: 'clientId',
        sortable: true,
        id: 'clientId'
      },
      {
        header: 'Cliente',
        accessor: (item) => item.clientName ?? '-',
        sortKey: 'clientName',
        sortable: true,
        id: 'clientName'
      },
      {
        header: 'Clave Catastral',
        accessor: (item) => item.cadastralKey ?? '-',
        sortKey: 'cadastralKey',
        sortable: true,
        id: 'cadastralKey'
      },
      {
        header: 'Título',
        accessor: (item) => item.titleCode ?? '-',
        sortKey: 'titleCode',
        sortable: true,
        id: 'titleCode'
      },
      {
        header: 'N° Título',
        accessor: (item) => String(item.titleNumber ?? '-'),
        sortKey: 'titleNumber',
        sortable: true,
        id: 'titleNumber',
        isColumnVisible: false
      },
      {
        header: 'Forma Pago',
        accessor: (item) => item.paymentMethod ?? '-',
        sortKey: 'paymentMethod',
        sortable: true,
        id: 'paymentMethod',
        isColumnVisible: false
      },
      {
        header: 'Estado',
        accessor: (item) => (
          <ColorChip
            label={getLabelIncomeStatus((item.status ?? '') as TypeIncomeStatus)}
            status={getColorIncomeStatus((item.status ?? '') as TypeIncomeStatus)}
            variant="soft"
            size="xs"
          />
        ),
        sortKey: 'status',
        sortable: true,
        id: 'status'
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
        header: 'Recargo',
        accessor: (item) => CurrencyFormatter.format(item.surchargeValue),
        sortKey: 'surchargeValue',
        sortable: true,
        isNumeric: true,
        id: 'surchargeValue'
      },
      {
        header: 'Intereses',
        accessor: (item) => CurrencyFormatter.format(item.interestValue),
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
        value: data.length.toLocaleString('es-EC'),
        columnId: 'incomeCode'
      },
      {
        label: 'TOTAL VALOR EPAA',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.titleValue || 0), 0)
        ),
        columnId: 'titleValue'
      },
      {
        label: 'TOTAL RECARGO',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.surchargeValue || 0), 0)
        ),
        columnId: 'surchargeValue'
      },
      {
        label: 'TOTAL INTERESES',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.interestValue || 0), 0)
        ),
        columnId: 'interestValue'
      },
      {
        label: 'TOTAL TASA BASURA',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.trashRateValue || 0), 0)
        ),
        columnId: 'trashRateValue'
      },
      {
        label: 'TOTAL DESC. TB',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.discountTrashRateValue || 0), 0)
        ),
        columnId: 'discountTrashRateValue'
      },
      {
        label: 'TOTAL DETALLE VALOR',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.detailValue || 0), 0)
        ),
        columnId: 'detailValue'
      },
      {
        label: 'TOTAL RECAUDADO',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.totalValue || 0), 0)
        ),
        highlight: true,
        columnId: 'totalValue'
      },
      {
        label: 'TOTAL DIFERENCIA',
        value: CurrencyFormatter.format(
          data.reduce((s, r) => s + Number(r.difference || 0), 0)
        ),
        columnId: 'difference'
      }
    ],
    [data]
  );

  return (
    <div className="payments-table-wrapper">
      <Table
        data={data}
        columns={columns}
        isLoading={isLoading}
        pagination
        pageSize={15}
        onSort={onSort}
        sortConfig={sortConfig}
        totalRows={totalRows}
        width="100"
        onExportPdf={onExportPdf}
        emptyState={
          <EmptyState
            message="No se encontraron facturas"
            description="No hay facturas de Red Facilito que coincidan con la fecha y filtros seleccionados."
            icon={IoInformationCircleOutline}
            variant="info"
          />
        }
      />
    </div>
  );
};
