import React, { useCallback, useMemo, useState } from 'react';
import {
  Table,
  type Column
} from '@/shared/presentation/components/Table/Table';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Avatar } from '@/shared/presentation/components/Avatar/Avatar';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import {
  getColorIncomeStatus,
  getLabelIncomeStatus,
  type TypeIncomeStatus
} from '@/shared/utils/IncomeStatus';
import { Eye, FileText } from 'lucide-react';
import type { ClientHistoryInvoiceGroup } from '../../../domain/models/ClientBillGroup';
import type { PendingReading } from '../../../domain/models/PendingReading';
import { useHistoryInvoicePdfPreview } from '../../hooks/pending-readings/useHistoryInvoicePdfPreview';
import { ClientHistoryInvoiceDetailsModal } from './ClientHistoryInvoiceDetailsModal';
import '../../styles/payments/PaymentsTable.css';

interface ClientHistoryInvoicesTableProps {
  groups: ClientHistoryInvoiceGroup[];
  isLoading: boolean;
}

function getInvoiceRowKey(item: PendingReading): string {
  return `${item.incomeCode}-${item.cadastralKey}-${item.year}-${item.month}`;
}

export const ClientHistoryInvoicesTable: React.FC<
  ClientHistoryInvoicesTableProps
> = ({ groups, isLoading }) => {
  const [selectedReading, setSelectedReading] = useState<PendingReading | null>(
    null
  );

  const pdfPreview = useHistoryInvoicePdfPreview();
  const { openSinglePreview, openGlobalPreview } = pdfPreview;

  // Flatten the invoices from all groups
  const data = useMemo(
    () => groups.flatMap((group) => group.invoices),
    [groups]
  );

  const groupByCadastralKey = useMemo(() => {
    const map = new Map<string, ClientHistoryInvoiceGroup>();
    groups.forEach((group) => {
      map.set(group.cadastralKey, group);
    });
    return map;
  }, [groups]);

  const handlePreviewGlobal = useCallback(() => {
    void openGlobalPreview(groups);
  }, [openGlobalPreview, groups]);

  const handlePreviewSingleRow = useCallback(
    (item: PendingReading) => {
      const parentGroup = groupByCadastralKey.get(item.cadastralKey);
      void openSinglePreview(item, parentGroup, getInvoiceRowKey(item));
    },
    [groupByCadastralKey, openSinglePreview]
  );

  const columns = useMemo<Column<PendingReading>[]>(
    () => [
      {
        header: 'Período',
        accessor: (item) => `${item.month}-${item.year}`,
        sortKey: 'year',
        sortable: true
      },
      {
        header: 'Cliente',
        accessor: (item) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Avatar name={`${item.name} ${item.lastName}`} size="sm" />
            <div>
              <div style={{ fontWeight: 500 }}>
                {item.name} {item.lastName}
              </div>
              <div
                style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}
              >
                {item.cardId}
              </div>
            </div>
          </div>
        )
      },
      {
        header: 'Clave Catastral',
        accessor: 'cadastralKey',
        sortable: true
      },
      {
        header: 'Consumo',
        accessor: (item) => `${item.consumption} m³`,
        sortable: false
      },
      {
        header: 'Valor EPAA',
        accessor: (item) =>
          CurrencyFormatter.format(Number(item.epaaValue) || 0),
        sortable: true,
        sortKey: 'epaaValue',
        isNumeric: true,
        id: 'epaaValue'
      },
      {
        header: 'Tasa Basura',
        accessor: (item) =>
          CurrencyFormatter.format(Number(item.totalTrashRate) || 0),
        sortable: true,
        sortKey: 'totalTrashRate',
        isNumeric: true,
        id: 'totalTrashRate'
      },
      {
        header: 'Recargo',
        accessor: (item) =>
          CurrencyFormatter.format(Number(item.surcharge) || 0),
        sortable: true,
        sortKey: 'surcharge',
        isNumeric: true,
        id: 'surcharge'
      },
      {
        header: 'Total Pagado',
        accessor: (item) =>
          CurrencyFormatter.format(Number(item.adjustedTotal || item.total) || 0),
        sortable: true,
        sortKey: 'total',
        isNumeric: true,
        id: 'total'
      },
      {
        header: 'Fecha Pago',
        accessor: (item) =>
          item.paymentDate ? (
            new Date(item.paymentDate).toLocaleDateString()
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ColorChip
                label="PENDIENTE"
                status={getColorIncomeStatus(
                  item.incomeStatus as TypeIncomeStatus
                )}
                variant="soft"
                size="xs"
              />
            </div>
          ),
        sortable: true,
        sortKey: 'paymentDate'
      },
      {
        header: 'Estado',
        accessor: (item) => (
          <ColorChip
            label={getLabelIncomeStatus(item.incomeStatus as TypeIncomeStatus)}
            status={getColorIncomeStatus(item.incomeStatus as TypeIncomeStatus)}
            variant="soft"
            size="xs"
          />
        ),
        sortable: true,
        sortKey: 'incomeStatus'
      },
      {
        header: 'Opciones',
        accessor: (item) => {
          const rowKey = getInvoiceRowKey(item);
          const isLoadingRow =
            pdfPreview.isLoading && pdfPreview.activeKey === rowKey;

          return (
            <div style={{ display: 'flex', gap: '8px' }}>
              <Tooltip content="Detalles" followCursor={false}>
                <Button
                  onClick={() => setSelectedReading(item)}
                  variant="ghost"
                  size="sm"
                  color="sky"
                  circle
                >
                  <Eye size={16} />
                </Button>
              </Tooltip>
              <Tooltip content="Vista previa PDF de esta factura" followCursor={false}>
                <Button
                  onClick={() => handlePreviewSingleRow(item)}
                  variant="ghost"
                  size="sm"
                  color="indigo"
                  circle
                  isLoading={isLoadingRow}
                >
                  <FileText size={16} />
                </Button>
              </Tooltip>
            </div>
          );
        }
      }
    ],
    [handlePreviewSingleRow, pdfPreview.activeKey, pdfPreview.isLoading]
  );

  const totalRows = useMemo(() => {
    const totalEpaa = data.reduce(
      (sum, item) => sum + (Number(item.epaaValue) || 0),
      0
    );
    const totalTrash = data.reduce(
      (sum, item) => sum + (Number(item.totalTrashRate) || 0),
      0
    );
    const totalSurcharge = data.reduce(
      (sum, item) => sum + (Number(item.surcharge) || 0),
      0
    );
    const totalAmount = data.reduce(
      (sum, item) => sum + (Number(item.adjustedTotal || item.total) || 0),
      0
    );

    return [
      {
        label: 'TOTAL VALOR EPAA',
        value: totalEpaa,
        columnId: 'epaaValue'
      },
      {
        label: 'TOTAL TASA BASURA',
        value: totalTrash,
        columnId: 'totalTrashRate'
      },
      {
        label: 'TOTAL RECARGO',
        value: totalSurcharge,
        columnId: 'surcharge'
      },
      {
        label: 'TOTAL PAGADO',
        value: totalAmount,
        highlight: true,
        columnId: 'total'
      }
    ];
  }, [data]);

  return (
    <div
      className="payments-table-wrapper"
      style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
    >
      <Table<PendingReading>
        data={data}
        columns={columns}
        isLoading={isLoading}
        pagination
        pageSize={15}
        totalRows={totalRows}
        onExportPdf={handlePreviewGlobal}
        width="100"
        emptyState={
          <EmptyState
            message="No se encontraron pagos"
            description="No hay facturas pagadas en el historial."
            variant="info"
          />
        }
        getRowColor={(item: PendingReading) => {
          if (item.incomeStatus === 'P') return 'neutral';
          return 'error';
        }}
      />

      <ClientHistoryInvoiceDetailsModal
        reading={selectedReading}
        isOpen={!!selectedReading}
        onClose={() => setSelectedReading(null)}
      />

      <DocumentPreviewModal
        isOpen={pdfPreview.isOpen}
        onClose={pdfPreview.closePreview}
        documentUrl={pdfPreview.documentUrl}
        title={pdfPreview.title}
        description={pdfPreview.description}
        fileName={pdfPreview.fileName}
        mimeType={pdfPreview.mimeType}
        isLoading={pdfPreview.isLoading}
        loadingMessage={pdfPreview.loadingMessage}
        errorMessage={pdfPreview.errorMessage}
        onOpenExternal={pdfPreview.openInNewTab}
      />
    </div>
  );
};
