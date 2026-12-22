import React, { useState, useMemo } from 'react';
import '../styles/ConnectionsTable.css';
import {
  Table,
  type Column,
  type ContextMenuItem
} from '@/shared/presentation/components/Table/Table';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Avatar } from '@/shared/presentation/components/Avatar/Avatar';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { useTablePdfExport } from '@/shared/presentation/hooks/useTablePdfExport';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Check,
  CheckCircle,
  EyeIcon,
  Printer,
  X,
  History,
  Sparkles,
  RotateCcw
} from 'lucide-react';
import {
  ConnectionStateHistoryModal,
  ChangeConnectionStateModal,
  RevertStateHistoryModal
} from '@/modules/connections/state-history';
import { FaTrashCan } from 'react-icons/fa6';
import { FaEdit, FaMapMarkerAlt } from 'react-icons/fa';
import type {
  Connection,
  ConnectionWithoutProperty
} from '../../domain/models/Connection';
import type { UpdateConnectionBasicRequest } from '../../domain/models/UpdateConnectionBasic';
import type { SortConfig } from '../hooks/useConnectionsViewModel';
import { IoInformationCircleOutline, IoWaterSharp } from 'react-icons/io5';
import { getConnectionStateChip } from '../utils/connectionStateChip';
import { BsTable } from 'react-icons/bs';
import { GiHexagonalNut } from 'react-icons/gi';

import { ConnectionDetailModal } from './ConnectionDetailModal';
import { ConnectionPhotoEvidenceModal } from './ConnectionPhotoEvidenceModal';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal';
import { useConnectionsContext } from '../context/ConnectionContext';
import { TechnicalDataSheetPdfGenerator } from './templates/pdf/TechnicalDataSheetPdfGenerator';
import { MdAddAPhoto, MdPhotoLibrary } from 'react-icons/md';
import { TiWarning } from 'react-icons/ti';
import { ConnectionPhotosPopoverModal } from './ConnectionPhotosPopoverModal';
import { RelativeTimeCell } from '@/shared/presentation/components/Timeline/RelativeTimeCell';
// ── Props ──────────────────────────────────────────────────────────────────────
interface ConnectionsTableProps {
  data: Connection[];
  isLoading: boolean;
  onEdit: (connection: Connection) => void;
  onDelete: (connection: Connection) => void;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  sortConfig?: SortConfig | null;
  onEndReached?: () => void;
  hasMore?: boolean;
  onViewOnMap: (connection: Connection) => void;
  /** Navega a la lista de incidentes filtrando por esta acometida (delegado al padre) */
  onViewIncidentsOnTable?: (connectionId: string) => void;
  onViewIncidentsOnMap?: (connectionId: string) => void;
  /** Handler opcional del ViewModel para actualizar fotos de evidencia y medidor */
  onUpdateConnectionBasic?: (
    request: UpdateConnectionBasicRequest
  ) => Promise<boolean>;
}

// ── Component ──────────────────────────────────────────────────────────────────
export const ConnectionsTable: React.FC<ConnectionsTableProps> = ({
  data,
  isLoading,
  onEdit,
  onDelete,
  onSort,
  sortConfig,
  onEndReached,
  hasMore,
  onViewOnMap,
  onViewIncidentsOnTable,
  onViewIncidentsOnMap,
  onUpdateConnectionBasic
}) => {
  const { t } = useTranslation();
  const { findAllConnectionsWithPropertyUseCase } = useConnectionsContext();
  const [selectedConnection, setSelectedConnection] =
    useState<Connection | null>(null);
  const [evidenceConnection, setEvidenceConnection] =
    useState<Connection | null>(null);
  const [historyConnectionId, setHistoryConnectionId] = useState<string | null>(
    null
  );
  const [changeStateConnection, setChangeStateConnection] =
    useState<Connection | null>(null);
  const [revertStateConnection, setRevertStateConnection] =
    useState<Connection | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileNamePDF, setFileNamePDF] = useState<string | null>(null);

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handlePreviewPdf = async (item: Connection) => {
    setIsPreviewOpen(true);
    setIsGeneratingPdf(true);
    try {
      // 1. Fetch full connection data using fallbacks for candidate search terms
      const candidateTerms = Array.from(
        new Set(
          [
            item.connectionCadastralKey,
            item.connectionId,
            item.connectionMeterNumber,
            item.clientId
          ].filter(
            (val): val is string =>
              typeof val === 'string' && val.trim().length > 0
          )
        )
      );

      let fullData: ConnectionWithoutProperty | null = null;

      const cleanCadastral = (item.connectionCadastralKey || '')
        .trim()
        .toLowerCase();
      const cleanId = (item.connectionId || '').trim().toLowerCase();
      const cleanSector =
        item.connectionSector != null
          ? String(item.connectionSector).trim()
          : '';
      const cleanAccount =
        item.connectionAccount != null
          ? String(item.connectionAccount).trim()
          : '';

      for (const queryTerm of candidateTerms) {
        try {
          const fullDataList =
            await findAllConnectionsWithPropertyUseCase.execute({
              limit: 100,
              offset: 0,
              query: queryTerm
            });
          if (fullDataList && fullDataList.length > 0) {
            // Prioritize:
            // 1. Exact match on Cadastral Key (most reliable and specific)
            // 2. Exact match on connectionId
            // 3. Exact match on Sector AND Account (both must match to prevent collisions with the same account in another sector)
            const match =
              (cleanCadastral
                ? fullDataList.find(
                  (c) =>
                    (c.connectionCadastralKey || '')
                      .trim()
                      .toLowerCase() === cleanCadastral
                )
                : null) ||
              (cleanId
                ? fullDataList.find(
                  (c) =>
                    (c.connectionId || '').trim().toLowerCase() === cleanId
                )
                : null) ||
              (cleanSector && cleanAccount
                ? fullDataList.find(
                  (c) =>
                    String(c.connectionSector ?? '').trim() === cleanSector &&
                    String(c.connectionAccount ?? '').trim() === cleanAccount
                )
                : null);

            if (match) {
              fullData = match;
              break;
            }
          }
        } catch (err) {
          // Ignore individual 404/not-found errors and try next candidate search term
        }
      }

      if (!fullData) {
        throw new Error(
          'No se pudo encontrar la información detallada de esta acometida en el sistema.'
        );
      }

      // 2. Generate PDF using the full data
      const generator = new TechnicalDataSheetPdfGenerator();
      const url = await generator.generateBlobUrl([fullData]);
      setPreviewUrl(url);
      setFileNamePDF(
        `FICHA_TECNICA_${item.connectionCadastralKey || item.connectionId || item.connectionMeterNumber || 'ACOMETIDA'}.pdf`
      );
    } catch (error) {
      console.error('Error generando la ficha técnica:', error);
      setIsPreviewOpen(false);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
    setTimeout(() => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
    }, 300);
  };
  // ── Columns ──────────────────────────────────────────────────────────────
  const columns: Column<Connection>[] = useMemo(
    () => [
      {
        header: t('connections.table.sector'),
        accessor: 'connectionSector',
        sortable: true,
        id: 'connectionSector'
      },
      {
        header: t('connections.table.client'),
        accessor: (item: Connection) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Avatar name={item.clientName} size="sm" />
            <div>
              <span
                style={{
                  fontWeight: 'bold'
                }}
              >
                {item.clientName}
              </span>
              <div style={{ fontWeight: 300, fontSize: '0.7125rem' }}>
                {item.clientId}
              </div>
            </div>
          </div>
        ),
        id: 'clientId'
      },
      {
        header: t('connections.table.meterNumber'),
        accessor: 'connectionMeterNumber',
        sortable: true,
        id: 'connectionMeterNumber'
      },
      // latest updating
      {
        header: t('connections.table.updatedAt', 'Actualización'),
        accessor: (item: Connection) => <RelativeTimeCell date={item.updatedAt} />,
        sortable: true,
        id: 'updatedAt'
      },
      {
        header: t('connections.table.cadastralKey'),
        accessor: 'connectionCadastralKey',
        sortable: true,
        id: 'connectionCadastralKey'
      },

      {
        header: t('connections.table.connectionType', 'Tipo de acometida'),
        accessor: (item: Connection) => {
          return (
            <ColorChip
              label={item.connectionTypeName}
              variant="ghost"
              color={
                item.connectionType === 'AGUA_POTABLE' ? '#2258C5' : '#a049db'
              }
              size="xs"
              icon={
                item.connectionType === 'AGUA_POTABLE' ? (
                  <IoWaterSharp size={14} />
                ) : (
                  <GiHexagonalNut size={14} />
                )
              }
            />
          );
        },
        sortable: true,
        id: 'connectionTypeName'
      },
      {
        header: t('connections.table.evidencePhotos', 'Fotografías'),
        accessor: (item: Connection) => {
          return (
            <div className="conn-table-actions-photod-wrapper">
              <div>
                <Tooltip
                  content={
                    item.connectionHasFacade
                      ? t(
                        'connections.table.viewPhotos',
                        'Ver evidencias fotográficas'
                      )
                      : t(
                        'connections.table.consultPhotos',
                        'Sin evidencias fotográficas'
                      )
                  }
                  position="top"
                  followCursor={false}
                >
                  <ConnectionPhotosPopoverModal
                    cadastralKey={
                      item.connectionCadastralKey || item.connectionId
                    }
                    connectionId={item.connectionId}
                    trigger={
                      <ColorChip
                        label={
                          item.connectionHasFacade
                            ? 'Tiene Fotografías'
                            : 'Sin Fotografías'
                        }
                        variant="soft"
                        color={item.connectionHasFacade ? '#22c55e' : '#ef4444'}
                        size="xs"
                        disabled={!item.connectionHasFacade}
                        icon={
                          item.connectionHasFacade ? (
                            <MdPhotoLibrary size={14} />
                          ) : (
                            <TiWarning size={14} />
                          )
                        }
                      />
                    }
                  />
                </Tooltip>
              </div>
              <div>
                <Tooltip
                  content={
                    item.connectionHasFacade
                      ? t(
                        'connections.table.viewPhotos',
                        'Agregar nuevas evidencias fotográficas'
                      )
                      : t(
                        'connections.table.consultPhotos',
                        'Agregar evidencias fotográficas'
                      )
                  }
                  position="top"
                  themeColor={item.connectionHasFacade ? 'success' : 'warning'}
                  followCursor={false}
                >
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => setEvidenceConnection(item)}
                    circle
                    color={item.connectionHasFacade ? 'success' : 'warning'}
                  >
                    <MdAddAPhoto size={18} />
                  </Button>
                </Tooltip>
              </div>
            </div>
          );
        },
        sortable: true,
        id: 'connectionHasFacade'
      },

      {
        header: t('connections.table.incidents', 'Incidentes'),
        accessor: (item: Connection) => {
          // PostgreSQL COUNT devuelve bigint → llega como string. Castear a Number.
          const count = Number(item.incidents ?? 0);

          return count > 0 ? (
            <div className="table-column-center">
              <Tooltip
                content={t(
                  'connections.table.incidentsCount',
                  `La acometida tiene ${count} incidente(s).`
                )}
                position="bottom"
                followCursor={false}
              >
                <ColorChip
                  label={count.toString()}
                  color="#ef4444" // Rojo = problema
                  icon={<AlertTriangle size={14} />} // Triángulo de alerta
                  variant="soft"
                  size="sm"
                />
              </Tooltip>
              <Tooltip
                content={'Ver incidentes tabla'}
                position="bottom"
                followCursor={false}
              >
                <Button
                  size="sm"
                  variant="ghost"
                  circle
                  style={{ color: '#ef4444' }}
                  onClick={() => onViewIncidentsOnTable?.(item.connectionId)}
                >
                  <BsTable size={14} />
                </Button>
              </Tooltip>
              <Tooltip
                content={'Ver incidentes en el mapa'}
                position="bottom"
                followCursor={false}
              >
                <Button
                  size="sm"
                  variant="ghost"
                  circle
                  style={{ color: '#ef4444' }}
                  onClick={() => onViewIncidentsOnMap?.(item.connectionId)}
                >
                  <FaMapMarkerAlt size={14} />
                </Button>
              </Tooltip>
            </div>
          ) : (
            <div className="table-column-center">
              <Tooltip
                content={t(
                  'connections.table.incidentsCount',
                  'La acometida no tiene incidentes.'
                )}
                position="bottom"
                followCursor={false}
              >
                <ColorChip
                  label="0"
                  color="#22c55e" // Verde = bueno
                  icon={<CheckCircle size={14} />} // Check = sin problemas
                  variant="soft"
                  size="sm"
                />
              </Tooltip>
            </div>
          );
        },
        sortable: true,
        sortKey: 'incidents',
        id: 'incidents'
      },
      {
        header: t('connections.table.contractNumber'),
        accessor: 'connectionContractNumber',
        sortable: true,
        id: 'connectionContractNumber'
      },
      {
        header: t('connections.table.rate'),
        accessor: 'connectionRateName',
        sortable: true,
        id: 'connectionRateName'
      },
      {
        header: t('connections.table.sewerage'),
        accessor: (item: Connection) => (
          <ColorChip
            label={
              item.connectionSewerage
                ? t('connections.table.yes')
                : t('connections.table.no')
            }
            color={item.connectionSewerage ? '#22c55e' : '#94a3b8'}
            icon={
              item.connectionSewerage ? <Check size={14} /> : <X size={14} />
            }
            variant="soft"
            size="sm"
          />
        ),
        id: 'connectionSewerage'
      },
      {
        header: t('connections.table.status'),
        accessor: (item: Connection) => {
          const chip = getConnectionStateChip(item.connectionStatus);
          return (
            <ColorChip
              label={chip.label}
              color={chip.color}
              icon={chip.icon}
              variant="soft"
              size="sm"
            />
          );
        },
        id: 'connectionStatus'
      },
      {
        header: t('connections.table.connectionIsReadable', 'Lecturable'),
        accessor: (item: Connection) => (
          <ColorChip
            label={
              item.connectionIsReadable
                ? t('connections.table.yes')
                : t('connections.table.no')
            }
            color={item.connectionIsReadable ? '#22c55e' : '#94a3b8'}
            icon={
              item.connectionIsReadable ? <Check size={14} /> : <X size={14} />
            }
            variant="soft"
            size="sm"
          />
        ),
        id: 'connectionIsReadable'
      },
      {
        header: t('connections.table.options'),
        accessor: (row: Connection) => (
          <div className="conn-table-actions">
            <Tooltip
              content={t('connections.table.edit')}
              position="top"
              followCursor={false}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onEdit(row)}
                circle
                color="sky"
              >
                <FaEdit size={14} />
              </Button>
            </Tooltip>
            <Tooltip
              content={t('connections.table.delete')}
              position="top"
              followCursor={false}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDelete(row)}
                circle
                style={{ color: 'var(--error)' }}
              >
                <FaTrashCan size={14} />
              </Button>
            </Tooltip>
            <Tooltip
              content={t('connections.table.viewDetails')}
              position="top"
              followCursor={false}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedConnection(row)}
                circle
                style={{ color: 'var(--success)' }}
              >
                <EyeIcon size={14} />
              </Button>
            </Tooltip>
            <Tooltip
              content={t(
                'connections.table.connectionCoordinates',
                'Ver en mapa'
              )}
              position="top"
              followCursor={false}
            >
              <Button
                size="sm"
                variant="ghost"
                color="red"
                onClick={() => onViewOnMap(row)}
                circle
              >
                <FaMapMarkerAlt size={14} />
              </Button>
            </Tooltip>
            <Tooltip
              content="Generar Ficha Técnica"
              position="top"
              followCursor={false}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handlePreviewPdf(row)}
                circle
                style={{ color: 'var(--primary)' }}
              >
                <Printer size={14} />
              </Button>
            </Tooltip>
            <Tooltip
              content={
                row.connectionHasFacade
                  ? t(
                    'connections.table.viewPhotos',
                    'Agregar nuevas evidencias fotográficas'
                  )
                  : t(
                    'connections.table.consultPhotos',
                    'Agregar evidencias fotográficas'
                  )
              }
              position="top"
              themeColor={row.connectionHasFacade ? 'success' : 'warning'}
              followCursor={false}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEvidenceConnection(row)}
                circle
                color={row.connectionHasFacade ? 'success' : 'warning'}
              >
                <MdAddAPhoto size={18} />
              </Button>
            </Tooltip>
          </div>
        )
      }
    ],
    [onEdit, onDelete, t]
  );

  console.log(data)

  const getContextMenuItems = (
    item: Connection
  ): ContextMenuItem<Connection>[] => {
    const items: ContextMenuItem<Connection>[] = [
      {
        label: t('connections.table.edit'),
        onClick: () => onEdit(item),
        icon: <FaEdit size={14} />,
        color: 'purple'
      },
      {
        label: t('connections.table.delete'),
        onClick: () => onDelete(item),
        icon: <FaTrashCan size={14} />,
        color: 'danger'
      },
      {
        label: t('connections.table.viewDetails'),
        onClick: () => setSelectedConnection(item),
        icon: <EyeIcon size={14} />,
        color: 'success'
      },
      {
        label: t('connections.table.connectionCoordinates', 'Ver en mapa'),
        onClick: () => onViewOnMap(item),
        icon: <FaMapMarkerAlt size={14} />,
        color: 'orange'
      },
      {
        label: '-',
        onClick: () => { },
        divider: true
      },
      {
        label: 'Evidencias Fotográficas',
        onClick: () => setEvidenceConnection(item),
        icon: <MdAddAPhoto size={14} />,
        color: 'primary'
      },
      {
        label: 'Generar Ficha Técnica PDF',
        onClick: () => handlePreviewPdf(item),
        icon: <Printer size={14} />,
        color: 'primary'
      },
      {
        label: '-',
        onClick: () => { },
        divider: true
      },
      {
        label: 'Historial de Estados',
        onClick: () => setHistoryConnectionId(item.connectionId),
        icon: <History size={14} />,
        color: 'primary',
        disabled: true
      },
      {
        label: 'Cambiar Estado',
        onClick: () => setChangeStateConnection(item),
        icon: <Sparkles size={14} />,
        color: 'purple',
        disabled: true
      },
      {
        label: 'Revertir Estado',
        onClick: () => setRevertStateConnection(item),
        icon: <RotateCcw size={14} />,
        color: 'danger',
        disabled: true
      }
    ];
    return items;
  };

  // ── PDF Export ────────────────────────────────────────────────────────────
  const { setShowPdfPreview, PdfPreviewModal } = useTablePdfExport<Connection>({
    data,
    availableColumns: columns
      .filter((c) => c.id)
      .map((c) => ({
        id: c.id as string,
        label: c.header as string,
        isDefault: true
      })),
    reportTitle: t('connections.table.reportTitle'),
    reportDescription: t('connections.table.reportDescription'),
    labelsHorizontal: {
      [t('readings.historyTable.readingDate')]:
        new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()
    },
    totalRows: [
      {
        label: t('connections.table.totalConnections'),
        value: data.length,
        highlight: true,
        columnId: 'connectionSector'
      }
    ],
    mapRowData: (item, selectedCols) => {
      const rowData: Record<string, string> = {
        connectionSector: String(item.connectionSector ?? '-'),
        clientId: item.clientId,
        connectionMeterNumber: item.connectionMeterNumber ?? '-',
        connectionCadastralKey: item.connectionCadastralKey ?? '-',
        connectionContractNumber: item.connectionContractNumber ?? '-',
        connectionRateName: item.connectionRateName ?? '-',
        connectionSewerage: item.connectionSewerage
          ? t('connections.table.yes')
          : t('connections.table.no'),
        connectionStatus: getConnectionStateChip(item.connectionStatus).label,
        connectionIsReadable: item.connectionIsReadable
          ? t('connections.table.yes')
          : t('connections.table.no')
      };
      return selectedCols.map((col) => rowData[col.id] || '-');
    }
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
        height: '100%'
      }}
    >
      <Table
        data={data}
        columns={columns}
        isLoading={isLoading}
        pagination
        pageSize={15}
        onSort={onSort}
        sortConfig={sortConfig}
        onExportPdf={() => setShowPdfPreview(true)}
        onEndReached={onEndReached}
        hasMore={hasMore}
        totalRows={[
          {
            label: t('connections.table.totalConnections'),
            value: data.length,
            highlight: true,
            columnId: 'connectionSector'
          }
        ]}
        width="100"
        emptyState={
          <EmptyState
            message={t('connections.table.noData')}
            description={t('connections.table.noDataDescription')}
            icon={IoInformationCircleOutline}
            variant="info"
          />
        }
        contextMenuItems={getContextMenuItems}
      />

      <ConnectionDetailModal
        isOpen={selectedConnection !== null}
        onClose={() => setSelectedConnection(null)}
        cadastralKey={
          selectedConnection?.connectionCadastralKey ||
          selectedConnection?.connectionId ||
          null
        }
      />

      <ConnectionPhotoEvidenceModal
        isOpen={evidenceConnection !== null}
        onClose={() => setEvidenceConnection(null)}
        connection={evidenceConnection}
        onUpdateConnectionBasic={onUpdateConnectionBasic}
      />

      {PdfPreviewModal}

      <DocumentPreviewModal
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        documentUrl={previewUrl}
        isLoading={isGeneratingPdf}
        title="Vista Previa de Ficha Técnica"
        fileName={fileNamePDF || 'FICHA_TECNICA.pdf'}
      />

      <ConnectionStateHistoryModal
        isOpen={historyConnectionId !== null}
        onClose={() => setHistoryConnectionId(null)}
        connectionId={historyConnectionId}
      />

      {changeStateConnection && (
        <ChangeConnectionStateModal
          isOpen={true}
          onClose={() => setChangeStateConnection(null)}
          connectionId={changeStateConnection.connectionId}
          currentStatusName={
            changeStateConnection.connectionStatus ? 'ACTIVA' : 'INACTIVA'
          }
        />
      )}

      {revertStateConnection && (
        <RevertStateHistoryModal
          isOpen={true}
          onClose={() => setRevertStateConnection(null)}
          connectionId={revertStateConnection.connectionId}
        />
      )}
    </div>
  );
};
