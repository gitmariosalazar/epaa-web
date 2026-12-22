import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import {
  CircularProgress,
  useSimulatedProgress
} from '@/shared/presentation/components/CircularProgress';

import { EvidenceFiles } from '@/shared/files';
import { PhotoLightbox } from '@/modules/incidents/presentation/components/PhotoLightbox';
import '@/modules/incidents/presentation/components/PhotoLightbox.css';
import { MdCable, MdPhotoLibrary } from 'react-icons/md';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Avatar } from '@/shared/presentation/components/Avatar/Avatar';
import { getConnectionStateChip } from '../utils/connectionStateChip';
import type {
  ConnectionBenefitResponse,
  ConnectionWithoutProperty
} from '../../domain/models/Connection';
import {
  Award,
  Building,
  Calendar,
  User,
  MapPin,
  Info,
  History,
  Settings,
  AlertTriangle,
  Phone,
  Mail,
  Check,
  X,
  Pause,
  Download,
  Eye,
  Activity,
  Sparkles,
  RotateCcw,
  IdCard,
  Tag
} from 'lucide-react';
import {
  useConnectionStateHistory,
  ConnectionStateHistoryTimeline,
  ChangeConnectionStateModal,
  RevertStateHistoryModal
} from '@/modules/connections/state-history';
import {
  ConnectionProvider,
  useConnectionsContext
} from '../context/ConnectionContext';
import { TechnicalDataSheetPdfGenerator } from './templates/pdf/TechnicalDataSheetPdfGenerator';
import { ReadingHistoryTable } from '@/modules/readings/presentation/components/ReadingHistoryTable';
import type { ReadingHistory } from '@/modules/readings/domain/models/ReadingHistory';
import {
  Table,
  type Column
} from '@/shared/presentation/components/Table/Table';
import type { HistoryMeters } from '../../domain/models/Connection';
import { decodeEWKBPoint, type Coordinate } from '@/shared/utils/geoUtils';
import './ConnectionDetailModal.css';
import { IoMdPhotos } from 'react-icons/io';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { Button } from '@/shared/presentation/components/Button/Button';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal';
import { PopoverModal } from '@/shared/presentation/components/PopoverModal';
import { ChangeMeterPage } from '../pages/ChangeMeterPage';
import { ConverDateToText } from '@/shared/utils/datetime/ConverDate';

interface ConnectionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  cadastralKey: string | null;
}

export const ConnectionDetailModal: React.FC<ConnectionDetailModalProps> = ({
  isOpen,
  onClose,
  cadastralKey
}) => {
  const { t } = useTranslation();
  const { getConnectionsUseCase, findAllConnectionsWithPropertyUseCase } =
    useConnectionsContext();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionData, setConnectionData] =
    useState<ConnectionWithoutProperty | null>(null);
  const [activeTab, setActiveTab] = useState<string>('section-general');
  const [isNavExpanded, setIsNavExpanded] = useState<boolean>(false);

  const loadingProgress = useSimulatedProgress(loading);

  const [lightboxFacadeIndex, setLightboxFacadeIndex] = useState<number | null>(
    null
  );
  const [lightboxMeterIndex, setLightboxMeterIndex] = useState<number | null>(
    null
  );
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileNamePDF, setFileNamePDF] = useState<string | null>(null);

  // Modal for to update meter number
  const [openUpdateMeterNumberModal, setOpenUpdateMeterNumberModal] =
    useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  // State History Modals & Hook
  const [isChangeStateModalOpen, setIsChangeStateModalOpen] = useState(false);
  const [isRevertStateModalOpen, setIsRevertStateModalOpen] = useState(false);
  const [selectedRecordToRevert, setSelectedRecordToRevert] = useState<
    number | undefined
  >(undefined);

  const {
    history: stateHistoryList,
    reversibleRecord,
    isLoading: isLoadingStateHistory,
    refreshAll: refreshStateHistory
  } = useConnectionStateHistory({
    connectionId: connectionData?.connectionId,
    autoFetch: isOpen && !!connectionData?.connectionId
  });

  const handleOpenUpdateMeterNumberModal = (
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    setAnchorEl(e.currentTarget);
    setOpenUpdateMeterNumberModal(true);
  };
  const handleCloseUpdateMeterNumberModal = () => {
    setOpenUpdateMeterNumberModal(false);
  };
  const handleSuccessUpdateMeterNumberModal = async () => {
    setOpenUpdateMeterNumberModal(false);
  };

  const handlePreviewPdf = async () => {
    if (!connectionData) return;
    setIsPreviewOpen(true);
    setIsGeneratingPdf(true);
    try {
      const generator = new TechnicalDataSheetPdfGenerator();
      const url = await generator.generateBlobUrl([connectionData]);
      setPreviewUrl(url);
      setFileNamePDF(
        `FICHA_TECNICA_${connectionData.connectionCadastralKey || connectionData.connectionId || connectionData.connectionMeterNumber || 'ACOMETIDA'}.pdf`
      );
    } catch (error) {
      console.error('Error generando vista previa de PDF:', error);
      setIsPreviewOpen(false);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!connectionData) return;
    setIsGeneratingPdf(true);
    try {
      const generator = new TechnicalDataSheetPdfGenerator();
      await generator.downloadPdf(
        [connectionData],
        `FICHA_TECNICA_${connectionData.connectionCadastralKey || connectionData.connectionId || connectionData.connectionMeterNumber || 'ACOMETIDA'}.pdf`
      );
    } catch (error) {
      console.error('Error downloading PDF:', error);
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

  useEffect(() => {
    let isMounted = true;
    const fetchDetails = async () => {
      if (!isOpen || !cadastralKey) return;

      setLoading(true);
      setError(null);

      const isTargetMatch = (
        c: ConnectionWithoutProperty,
        targetId: string,
        targetAccount?: string | number | null,
        targetSector?: string | number | null
      ) => {
        const cleanTarget = targetId.trim().toLowerCase();
        const cleanConnId = (c.connectionId || '').trim().toLowerCase();
        const cleanCadastral = (c.connectionCadastralKey || '')
          .trim()
          .toLowerCase();
        const cleanAccount = c.connectionAccount
          ? String(c.connectionAccount).trim()
          : '';
        const cleanSector = c.connectionSector
          ? String(c.connectionSector).trim()
          : '';
        const targetAccStr =
          targetAccount != null ? String(targetAccount).trim() : '';
        const targetSectorStr =
          targetSector != null ? String(targetSector).trim() : '';

        // Coincidencia exacta por ID o Clave Catastral
        if (cleanConnId === cleanTarget || cleanCadastral === cleanTarget) {
          return true;
        }

        // Si se compara por cuenta, OBLIGATORIAMENTE debe coincidir también el sector
        if (
          targetAccStr.length > 0 &&
          cleanAccount === targetAccStr &&
          targetSectorStr.length > 0 &&
          cleanSector === targetSectorStr
        ) {
          return true;
        }

        return false;
      };

      try {
        let foundData: ConnectionWithoutProperty | null = null;

        // 1. Direct query with cadastralKey
        try {
          const results = await findAllConnectionsWithPropertyUseCase.execute({
            limit: 50,
            offset: 0,
            query: cadastralKey
          });
          if (results && results.length > 0) {
            foundData =
              results.find((c) => isTargetMatch(c, cadastralKey)) || null;
          }
        } catch {
          // If 404 or error, continue to fallback search
        }

        // 2. Fallback: Query basic connections first to resolve clientId or meter number
        if (!foundData) {
          try {
            const paginated = await getConnectionsUseCase.execute(
              50,
              0,
              cadastralKey
            );
            if (paginated && paginated.length > 0) {
              const cleanTarget = cadastralKey.trim().toLowerCase();
              const matchedBasic =
                paginated.find(
                  (c) =>
                    (c.connectionCadastralKey &&
                      c.connectionCadastralKey.trim().toLowerCase() ===
                      cleanTarget) ||
                    (c.connectionId &&
                      c.connectionId.trim().toLowerCase() === cleanTarget)
                ) || paginated[0];

              // Prioritizar Clave Catastral y acometidaId por encima de medidor o cliente
              const fallbackSearchTerms = [
                matchedBasic.connectionCadastralKey,
                matchedBasic.connectionId,
                matchedBasic.connectionMeterNumber,
                matchedBasic.clientId
              ].filter(
                (term): term is string =>
                  typeof term === 'string' && term.trim().length > 0
              );

              for (const term of fallbackSearchTerms) {
                try {
                  const fallbackResults =
                    await findAllConnectionsWithPropertyUseCase.execute({
                      limit: 100,
                      offset: 0,
                      query: term
                    });
                  if (fallbackResults && fallbackResults.length > 0) {
                    const match = fallbackResults.find((c) =>
                      isTargetMatch(
                        c,
                        matchedBasic.connectionId,
                        matchedBasic.connectionAccount,
                        matchedBasic.connectionSector
                      )
                    );
                    if (match) {
                      foundData = match;
                      break;
                    }
                  }
                } catch {
                  // Try next fallback search term
                }
              }
            }
          } catch {
            // Fallback search failed
          }
        }

        if (isMounted) {
          if (foundData) {
            setConnectionData(foundData);
          } else {
            setError(
              t(
                'connections.table.noData',
                'No se encontraron datos para esta acometida.'
              )
            );
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(
            t(
              'connections.table.fetchError',
              'Error al cargar los detalles de la acometida.'
            )
          );
          console.error(err);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      isMounted = false;
    };
  }, [
    isOpen,
    cadastralKey,
    findAllConnectionsWithPropertyUseCase,
    getConnectionsUseCase,
    t
  ]);

  const handleClose = () => {
    setActiveTab('general');
    setConnectionData(null);
    onClose();
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveTab(id);
    }
  };

  const navItems = [
    {
      id: 'section-general',
      label: t('connections.detail.general', 'Informacion Basica'),
      icon: <Info size={16} />
    },
    {
      id: 'section-client',
      label: t('connections.detail.client', 'Datos del Cliente'),
      icon: <User size={16} />
    },
    {
      id: 'section-benefits',
      label: t('connections.detail.benefits', 'Beneficios'),
      icon: <Award size={16} />
    },
    {
      id: 'section-readings',
      label: t('connections.detail.readings', 'Historial de Lecturas'),
      icon: <History size={16} />
    },
    {
      id: 'section-meters',
      label: t('connections.detail.meters', 'Historial de Medidores'),
      icon: <Settings size={16} />
    },
    {
      id: 'section-state-history',
      label: 'Historial de Estados',
      icon: <Activity size={16} />
    },
    {
      id: 'section-photos-facade',
      label: t('connections.detail.photos', 'Evidencias Fachada'),
      icon: <MdPhotoLibrary size={16} />
    },
    {
      id: 'section-photos-meter',
      label: t('connections.detail.photos', 'Evidencias Medidor'),
      icon: <IoMdPhotos size={16} />
    }
  ];

  const renderGeneralInfo = () => {
    if (!connectionData) return null;
    const statusChip = getConnectionStateChip(connectionData.connectionStatus);

    return (
      <div
        id="section-general"
        className="connection-section-card connection-general-grid"
      >
        <div className="connection-info-column">
          <h3 className="connection-section-title connection-section-title--blue">
            <span className="connection-section-icon">
              <Info size={18} />
            </span>
            Información Principal
          </h3>
          <div className="connection-data-grid">
            <strong className="connection-data-label">C. Catastral:</strong>
            <span className="connection-data-value">
              {connectionData.connectionCadastralKey || '—'}
            </span>

            <strong className="connection-data-label">Cuenta:</strong>
            <span className="connection-data-value">
              {connectionData.connectionAccount || '—'}
            </span>

            <strong className="connection-data-label">Medidor:</strong>
            <span className="connection-data-value connection-data-highlight">
              {connectionData.connectionMeterNumber || '—'}
            </span>

            <strong className="connection-data-label">Contrato:</strong>
            <span className="connection-data-value">
              {connectionData.connectionContractNumber || '—'}
            </span>

            <strong className="connection-data-label">Estado:</strong>
            <div>
              <ColorChip
                label={statusChip.label}
                color={statusChip.color}
                icon={statusChip.icon}
                variant="soft"
                size="sm"
              />
            </div>

            <strong className="connection-data-label">Tarifa:</strong>
            <div>
              <ColorChip
                label={connectionData.connectionRateName || '—'}
                variant="ghost"
                size="sm"
              />
            </div>
          </div>
        </div>

        <div className="connection-info-column">
          <h3 className="connection-section-title connection-section-title--teal">
            <span className="connection-section-icon">
              <MapPin size={18} />
            </span>
            Ubicación
          </h3>
          <div className="connection-data-grid">
            <strong className="connection-data-label">Sector:</strong>
            <span className="connection-data-value">
              {connectionData.connectionSector || '—'}
            </span>

            <strong className="connection-data-label">Zona:</strong>
            <span className="connection-data-value">
              {connectionData.zoneName
                ? `${connectionData.zoneCode} – ${connectionData.zoneName}`
                : '—'}
            </span>

            <strong className="connection-data-label">Dirección:</strong>
            <span className="connection-data-value">
              {connectionData.connectionAddress || '—'}
            </span>

            <strong className="connection-data-label">Referencia:</strong>
            <span className="connection-data-value">
              {connectionData.connectionReference || '—'}
            </span>

            <strong className="connection-data-label">Coordenadas:</strong>
            <span className="connection-data-coords">
              {(() => {
                const coords = connectionData.connectionCoordinates
                  ? decodeEWKBPoint(connectionData.connectionCoordinates)
                  : (connectionData as any).latitude &&
                    (connectionData as any).longitude
                    ? {
                      lat: Number((connectionData as any).latitude),
                      lng: Number((connectionData as any).longitude)
                    }
                    : null;
                return coords
                  ? `${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`
                  : '—';
              })()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderFacadePhotos = () => {
    const photosFacade = connectionData?.photoFacade || [];
    return (
      <div
        id="section-photos-facade"
        className="connection-section-card connection-photos-section"
      >
        <h3 className="connection-section-title connection-section-title--rose connection-section-title-mb">
          <span className="connection-section-icon">
            <MdPhotoLibrary size={18} />
          </span>
          Evidencias – Fotos de Fachada
          <span className="connection-section-count">
            {photosFacade.length}
          </span>
        </h3>
        {photosFacade.length > 0 ? (
          <div className="photos-gallery">
            {photosFacade.map((photo, idx) => (
              <EvidenceFiles
                key={photo.id}
                fileId={photo.id}
                filePath={photo.imagePath}
                type={photo.photoType}
                category="connection_documents"
                onClick={() => setLightboxFacadeIndex(idx)}
              />
            ))}
          </div>
        ) : (
          <div className="evidence-empty-state">
            <EmptyState
              message="Sin evidencia de fachada"
              description="No se ha agregado evidencia."
              icon={<MdPhotoLibrary size={35} className="icon-error-color" />}
              variant="warning"
            />
          </div>
        )}
      </div>
    );
  };

  const renderMeterPhotos = () => {
    const photosMeter = connectionData?.photoMeter || [];
    return (
      <div
        id="section-photos-meter"
        className="connection-section-card connection-photos-section"
      >
        <h3 className="connection-section-title connection-section-title--orange connection-section-title-mb">
          <span className="connection-section-icon">
            <MdPhotoLibrary size={18} />
          </span>
          Evidencias – Fotos de Medidor
          <span className="connection-section-count">{photosMeter.length}</span>
        </h3>
        {photosMeter.length > 0 ? (
          <div className="photos-gallery">
            {photosMeter.map((photo, idx) => (
              <EvidenceFiles
                key={photo.id}
                fileId={photo.id}
                filePath={photo.imagePath}
                type={photo.photoType}
                category="connection_documents"
                onClick={() => setLightboxMeterIndex(idx)}
              />
            ))}
          </div>
        ) : (
          <div className="evidence-empty-state">
            <EmptyState
              message="Sin evidencia de medidor"
              description="No se ha agregado evidencia."
              icon={<MdPhotoLibrary size={35} className="icon-error-color" />}
              variant="warning"
            />
          </div>
        )}
      </div>
    );
  };

  const renderClientInfo = () => {
    if (!connectionData) return null;
    const isCompany = !!connectionData.company;
    const client = isCompany ? connectionData.company : connectionData.person;

    if (!client) {
      return (
        <div id="section-client" className="connection-empty-state">
          No hay información de cliente disponible.
        </div>
      );
    }

    const name = isCompany
      ? connectionData.company?.businessName
      : `${connectionData.person?.firstName || ''} ${connectionData.person?.lastName || ''}`.trim();
    const identifier = isCompany
      ? connectionData.company?.ruc
      : connectionData.clientId;

    return (
      <div
        id="section-client"
        className="connection-section-card connection-client-section"
      >
        <h3 className="connection-section-title connection-section-title--indigo">
          <span className="connection-section-icon">
            <User size={18} />
          </span>
          Datos del Cliente
        </h3>

        <div className="connection-client-header">
          <div className="connection-client-avatar-wrapper">
            <Avatar
              name={name || ' '}
              size="lg"
            />
            <span
              className={`connection-client-avatar-badge ${isCompany ? 'is-company' : 'is-person'}`}
              title={isCompany ? 'Persona Jurídica' : 'Persona Natural'}
            >
              {isCompany ? <Building size={11} /> : <User size={11} />}
            </span>
          </div>
          <div className="connection-client-meta">
            <h2 className="connection-client-name">
              {isCompany ? <Building size={18} /> : <User size={18} />}
              <span>{name}</span>
            </h2>
            {identifier && (
              <ColorChip
                label={identifier}
                icon={<IdCard size={13} />}
                variant="soft"
                size="xs"
                className="connection-client-id-chip"
              />
            )}
          </div>
        </div>

        <div className="connection-contact-grid">
          <div className="connection-contact-column">
            <div className="connection-contact-item">
              <div className="connection-contact-icon">
                <MapPin size={15} />
              </div>
              <span>{client.address || 'Sin dirección registrada'}</span>
            </div>
            <div className="connection-contact-item">
              <div className="connection-contact-icon">
                <Phone size={15} />
              </div>
              <span>
                {client.phones && client.phones.length > 0
                  ? client.phones.map((phone) => phone.numero).join(', ')
                  : 'Sin teléfonos'}
              </span>
            </div>
            <div className="connection-contact-item">
              <div className="connection-contact-icon">
                <Mail size={15} />
              </div>
              <span>
                {client.emails && client.emails.length > 0
                  ? client.emails.map((email) => email.email).join(', ')
                  : 'Sin correos'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const formatBenefitDate = (value: string | null | undefined): string => {
    if (!value) return '—';
    const trimmed = value.trim();
    if (!trimmed) return '—';
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (dateOnlyMatch) {
      return `${dateOnlyMatch[3]}/${dateOnlyMatch[2]}/${dateOnlyMatch[1]}`;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      return trimmed;
    }
    return parsed.toLocaleDateString('es-EC');
  };

  const resolveBenefitStatusMeta = (rawStatus: string | null | undefined) => {
    const normalized = (rawStatus ?? '').trim().toUpperCase();
    if (
      normalized === 'ACTIVO' ||
      normalized === 'ACTIVE' ||
      normalized === 'A' ||
      normalized === 'VIGENTE'
    ) {
      return {
        label: normalized === 'A' ? 'ACTIVO' : normalized,
        color: 'var(--success)',
        tone: 'active',
        icon: <Check size={12} />,
        priority: 0
      };
    }
    if (
      normalized === 'REVOCADO' ||
      normalized === 'INACTIVO' ||
      normalized === 'INACTIVE' ||
      normalized === 'I' ||
      normalized === 'ANULADO'
    ) {
      return {
        label: normalized === 'I' ? 'INACTIVO' : normalized,
        color: 'var(--error)',
        tone: 'inactive',
        icon: <X size={12} />,
        priority: 2
      };
    }
    if (
      normalized === 'VENCIDO' ||
      normalized === 'SUSPENDIDO' ||
      normalized === 'EXPIRADO'
    ) {
      return {
        label: normalized,
        color: 'var(--warning)',
        tone: 'warning',
        icon: <Pause size={12} />,
        priority: 1
      };
    }
    return {
      label: normalized || 'SIN ESTADO',
      color: 'var(--gray)',
      tone: 'neutral',
      icon: null,
      priority: 3
    };
  };

  const renderBenefitsSection = () => {
    if (!connectionData) return null;
    const rawBenefits: ConnectionBenefitResponse[] = Array.isArray(
      connectionData.benefits
    )
      ? connectionData.benefits
      : [];

    const sortedBenefits = [...rawBenefits].sort((a, b) => {
      const pA = resolveBenefitStatusMeta(a.status).priority;
      const pB = resolveBenefitStatusMeta(b.status).priority;
      if (pA !== pB) return pA - pB;
      return (b.startDate ?? '').localeCompare(a.startDate ?? '');
    });

    return (
      <div
        id="section-benefits"
        className="connection-section-card connection-benefits-section"
      >
        <h3 className="connection-section-title connection-section-title--emerald">
          <span className="connection-section-icon">
            <Award size={18} />
          </span>
          Beneficios y Exoneraciones
          <span className="connection-section-count">
            {sortedBenefits.length}
          </span>
        </h3>

        {sortedBenefits.length > 0 ? (
          <div className="connection-benefits-list">
            {sortedBenefits.map((benefit, index) => {
              const statusMeta = resolveBenefitStatusMeta(benefit.status);
              const title =
                benefit.benefitName?.trim() ||
                benefit.description?.trim() ||
                `Beneficio #${benefit.benefitTypeId}`;
              const showDescription =
                Boolean(benefit.description?.trim()) &&
                benefit.description?.trim().toLowerCase() !==
                title.toLowerCase();

              const groups = [benefit.benefitGroup, benefit.benefitTypeGroup]
                .map((g) => g?.trim())
                .filter((g): g is string => Boolean(g));
              const uniqueGroups = Array.from(new Set(groups));

              return (
                <div
                  key={`${benefit.connectionId}-${benefit.benefitTypeId}-${benefit.startDate ?? index}`}
                  className={`connection-benefit-card connection-benefit-card--${statusMeta.tone}`}
                >
                  <div className="connection-benefit-header">
                    <div className="connection-benefit-title-group">
                      <h4 className="connection-benefit-title">{title}</h4>
                      {uniqueGroups.length > 0 && (
                        <div className="connection-benefit-tags">
                          {uniqueGroups.map((group) => (
                            <span
                              key={group}
                              className="connection-benefit-tag"
                            >
                              <Tag size={11} />
                              {group}
                            </span>
                          ))}
                          <span className='connection-benefit-description'>(Únicamente puede ser beneficiado en una acometida)</span>
                        </div>
                      )}
                    </div>
                    <ColorChip
                      label={statusMeta.label}
                      color={statusMeta.color}
                      icon={statusMeta.icon}
                      variant="soft"
                      size="xs"
                    />
                    <Tooltip content={`Acometida en la que se aplica el beneficio: ${benefit.connectionId}`}
                      followCursor={false}
                    >
                      <ColorChip
                        label={benefit.connectionId?.toString()}
                        color={'var(--info)'}
                        variant="soft"
                        size="xs"
                        icon={<MdCable size={12} />}
                      />
                    </Tooltip>
                  </div>

                  {showDescription && (
                    <p className="connection-benefit-description">
                      {benefit.description}
                    </p>
                  )}

                  <div className="connection-benefit-meta-grid">
                    <div className="connection-benefit-meta-item">
                      <span className="connection-benefit-meta-label">
                        <Calendar size={12} />
                        Fecha inicio
                      </span>
                      <span className="connection-benefit-meta-value">
                        {ConverDateToText(benefit.startDate)}
                      </span>
                    </div>

                    <div className="connection-benefit-meta-item">
                      <span className="connection-benefit-meta-label">
                        <Calendar size={12} />
                        Fecha fin
                      </span>
                      <span className="connection-benefit-meta-value">
                        {benefit.endDate
                          ? formatBenefitDate(benefit.endDate)
                          : statusMeta.tone === 'active'
                            ? 'Vigente'
                            : '—'}
                      </span>
                    </div>

                    <div className="connection-benefit-meta-item">
                      <span className="connection-benefit-meta-label">
                        Tipo / Concepto
                      </span>
                      <span className="connection-benefit-meta-value connection-benefit-meta-mono">
                        Tipo #{benefit.benefitTypeId}
                        {benefit.billingConceptId !== null &&
                          benefit.billingConceptId !== undefined
                          ? ` · Conc. #${benefit.billingConceptId}`
                          : ''}
                      </span>
                    </div>
                  </div>

                  {benefit.endReason?.trim() && (
                    <div className="connection-benefit-end-reason">
                      <strong>Motivo de cierre:</strong> {benefit.endReason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="evidence-empty-state">
            <EmptyState
              message="Sin beneficios registrados"
              description="Esta acometida no cuenta con beneficios o exoneraciones aplicadas."
              icon={<Award size={32} />}
              variant="info"
            />
          </div>
        )}
      </div>
    );
  };

  const renderReadingsHistory = () => {
    if (
      !connectionData ||
      !connectionData.lastReadings ||
      connectionData.lastReadings.length === 0
    ) {
      return (
        <div id="section-readings" className="connection-empty-state">
          <History size={48} className="connection-empty-icon" />
          <p>No hay historial de lecturas para esta acometida.</p>
        </div>
      );
    }

    const mappedReadings: ReadingHistory[] = connectionData.lastReadings.map(
      (lr, idx) => {
        const current = Number(lr.readingValueCurrent) || 0;
        const previous = Number(lr.readingValuePreview) || 0;
        const date = new Date(lr.readingDate);
        return {
          readingId: idx + 1,
          connectionId: lr.cadastralKey,
          meterNumber: lr.meterNumber,
          cardId: lr.cardId,
          clientName: lr.clientName,
          readingYear: isNaN(date.getFullYear()) ? 0 : date.getFullYear(),
          readingMonth: lr.readingMonth || '',
          readingDate: date,
          readingTime: lr.readingTime || '00:00:00',
          previousReading: previous,
          currentReading: current,
          consumption: current - previous,
          observation: lr.novelty || 'NOT_READ',
          readingValue: 0 // LastReading doesn't include the monetary value
        } as ReadingHistory;
      }
    );

    const locationLastReading =
      connectionData.lastReadings[0].locationReading ?? '';
    const decodedLocation: Coordinate | null = locationLastReading
      ? decodeEWKBPoint(locationLastReading)
      : null;
    console.log('decodedLocation', decodedLocation);

    return (
      <div
        id="section-readings"
        className="connection-section-card connection-table-section"
      >
        <h3 className="connection-section-title connection-section-title--sky connection-section-title-mb">
          <span className="connection-section-icon">
            <History size={18} />
          </span>
          Historial de Lecturas
        </h3>
        <ReadingHistoryTable
          history={mappedReadings}
          isLoading={false}
          connectionInfo={{
            cadastralKey: connectionData.connectionId ?? '',
            meterNumber: connectionData.connectionMeterNumber ?? '',
            clientName: connectionData.company ? connectionData.company.businessName : connectionData.person?.firstName + " " + connectionData.person?.lastName,
            clientId: connectionData.clientId ?? ''
          }}
          onUpdateMeterNumber={handleOpenUpdateMeterNumberModal}
        />
      </div>
    );
  };

  const renderMetersHistory = () => {
    if (
      !connectionData ||
      !connectionData.historyMeters ||
      connectionData.historyMeters.length === 0
    ) {
      return (
        <div id="section-meters" className="connection-empty-state">
          <Settings size={48} className="connection-empty-icon" />
          <p>No hay historial de cambios de medidor para esta acometida.</p>
        </div>
      );
    }

    const meterColumns: Column<HistoryMeters>[] = [
      {
        header: 'Fecha Inst.',
        accessor: (row) =>
          row.installationDate
            ? new Date(row.installationDate).toLocaleDateString()
            : '—',
        id: 'installationDate'
      },
      {
        header: 'Fecha Desinst.',
        accessor: (row) =>
          row.uninstallationDate
            ? new Date(row.uninstallationDate).toLocaleDateString()
            : '—',
        id: 'uninstallationDate'
      },
      {
        header: 'Medidor Ant.',
        accessor: (row) => (
          <ColorChip
            label={row.previousMeter || '—'}
            variant="ghost"
            size="xs"
          />
        ),
        id: 'previousMeter'
      },
      {
        header: 'Medidor Nuevo',
        accessor: (row) => (
          <ColorChip
            label={row.newMeter || '—'}
            color="var(--primary)"
            variant="soft"
            size="xs"
          />
        ),
        id: 'newMeter'
      },
      {
        header: 'Estado',
        accessor: (row) => (
          <ColorChip
            label={row.status || '—'}
            variant="soft"
            size="xs"
            color={
              row.status === 'ACTIVO'
                ? 'var(--success)'
                : row.status === 'INACTIVO'
                  ? 'var(--error)'
                  : row.status === 'SUSPENDIDO'
                    ? 'var(--warning)'
                    : 'var(--gray)'
            }
            icon={
              row.status === 'ACTIVO' ? (
                <Check size={12} />
              ) : row.status === 'INACTIVO' ? (
                <X size={12} />
              ) : row.status === 'SUSPENDIDO' ? (
                <Pause size={12} />
              ) : null
            }
          />
        ),
        id: 'status'
      },
      {
        header: 'Observación',
        accessor: (row) => (
          <div className="connection-observation-cell">
            {row.observation || '—'}
          </div>
        ),
        id: 'observation'
      }
    ];

    return (
      <div
        id="section-meters"
        className="connection-section-card connection-table-section"
      >
        <h3 className="connection-section-title connection-section-title--amber connection-section-title-mb">
          <span className="connection-section-icon">
            <Settings size={18} />
          </span>
          Historial de Medidores
        </h3>
        <Table<HistoryMeters>
          columns={meterColumns}
          data={connectionData.historyMeters || []}
          isLoading={false}
          pagination={true}
          pageSize={5}
        />
      </div>
    );
  };

  const renderStateHistorySection = () => {
    if (!connectionData) return null;
    return (
      <div
        id="section-state-history"
        className="connection-section-card connection-table-section"
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px'
          }}
        >
          <h3
            className="connection-section-title connection-section-title--violet"
            style={{ margin: 0, flex: 1, marginRight: '12px' }}
          >
            <span className="connection-section-icon">
              <Activity size={18} />
            </span>
            Historial de Estados y Auditoría
          </h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Tooltip
              content="Revertir última transición"
              followCursor={false}
              themeColor="info"
            >
              <Button
                size="xs"
                variant="outline"
                leftIcon={<RotateCcw size={14} />}
                disabled={true || !reversibleRecord?.isReversible}
                onClick={() => {
                  setSelectedRecordToRevert(undefined);
                  setIsRevertStateModalOpen(true);
                }}
              >
                Revertir
              </Button>
            </Tooltip>
            <Tooltip
              content="Cambiar estado"
              followCursor={false}
              themeColor="info"
            >
              <Button
                size="xs"
                variant="primary"
                leftIcon={<Sparkles size={14} />}
                onClick={() => setIsChangeStateModalOpen(true)}
                disabled={true}
              >
                Cambiar Estado
              </Button>
            </Tooltip>
          </div>
        </div>

        <ConnectionStateHistoryTimeline
          history={stateHistoryList}
          isLoading={isLoadingStateHistory}
          reversibleHistorialId={reversibleRecord?.record?.historialId}
          onRevertTransition={(record) => {
            setSelectedRecordToRevert(record.historialId);
            setIsRevertStateModalOpen(true);
          }}
        />
      </div>
    );
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={`Detalles de Acometida: ${cadastralKey || ''}`}
        size="xxl"
        height="100%"
      >
        <div className="connection-modal-body">
          {loading ? (
            <div className="connection-loading-state">
              <CircularProgress
                progress={loadingProgress}
                size={100}
                strokeWidth={8}
                label={t('common.loading', 'Cargando detalles...')}
              />
            </div>
          ) : error ? (
            <div className="connection-error-state">
              <div className="connection-error-icon">
                <AlertTriangle size={40} />
              </div>
              <p>{error}</p>
            </div>
          ) : connectionData ? (
            <div className="connection-content-layout">
              {/* Sidebar Navigation */}
              <div
                onMouseEnter={() => setIsNavExpanded(true)}
                onMouseLeave={() => setIsNavExpanded(false)}
                className={`connection-sidebar ${isNavExpanded ? 'expanded' : 'collapsed'}`}
              >
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => scrollToSection(item.id)}
                    title={!isNavExpanded ? item.label : undefined}
                    className={`connection-nav-item ${activeTab === item.id ? 'active' : 'inactive'}`}
                  >
                    <div className="connection-nav-icon">{item.icon}</div>
                    <span className="connection-nav-label">{item.label}</span>
                  </button>
                ))}
              </div>

              {/* Scrollable Content */}
              <div className="connection-scrollable-content custom-scrollbar">
                {renderGeneralInfo()}
                {renderClientInfo()}
                {renderBenefitsSection()}
                {renderReadingsHistory()}
                {renderMetersHistory()}
                {renderStateHistorySection()}
                {renderFacadePhotos()}
                {renderMeterPhotos()}
              </div>

              {/* Floating Action Buttons for PDF */}
              <div className="connection-fab-wrapper">
                <Tooltip
                  content="Vista Previa de Ficha Técnica"
                  followCursor={false}
                >
                  <Button
                    onClick={handlePreviewPdf}
                    className="connection-fab-btn"
                    disabled={isGeneratingPdf}
                    color="indigo"
                    variant="outline"
                    size="small"
                  >
                    {isGeneratingPdf ? (
                      <div className="connection-fab-spinner" role="status" />
                    ) : (
                      <Eye size={20} />
                    )}
                  </Button>
                </Tooltip>

                <Tooltip content="Descargar Ficha Técnica" followCursor={false}>
                  <Button
                    onClick={handleDownloadPdf}
                    className="connection-fab-btn"
                    disabled={isGeneratingPdf}
                    color="indigo"
                    variant="primary"
                    size="small"
                  >
                    {isGeneratingPdf ? (
                      <div className="connection-fab-spinner" role="status" />
                    ) : (
                      <Download size={20} />
                    )}
                  </Button>
                </Tooltip>
              </div>
            </div>
          ) : null}
        </div>
      </Modal>

      {/* Lightbox for Facade Photos */}
      {lightboxFacadeIndex !== null &&
        connectionData?.photoFacade &&
        connectionData.photoFacade.length > 0 && (
          <PhotoLightbox
            photos={connectionData.photoFacade.map((p) => ({
              photoId: p.id,
              filePath: p.imagePath,
              type: p.photoType
            }))}
            activeIndex={lightboxFacadeIndex}
            category="connection_documents"
            onClose={() => setLightboxFacadeIndex(null)}
            onIndexChange={setLightboxFacadeIndex}
          />
        )}

      {/* Lightbox for Meter Photos */}
      {lightboxMeterIndex !== null &&
        connectionData?.photoMeter &&
        connectionData.photoMeter.length > 0 && (
          <PhotoLightbox
            photos={connectionData.photoMeter.map((p) => ({
              photoId: p.id,
              filePath: p.imagePath,
              type: p.photoType
            }))}
            activeIndex={lightboxMeterIndex}
            category="connection_documents"
            onClose={() => setLightboxMeterIndex(null)}
            onIndexChange={setLightboxMeterIndex}
          />
        )}

      <DocumentPreviewModal
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        documentUrl={previewUrl}
        isLoading={isGeneratingPdf}
        title="Vista Previa de Ficha Técnica"
        fileName={fileNamePDF || 'FICHA_TECNICA_ACOMETIDA.pdf'}
      />

      {connectionData && (
        <PopoverModal
          isOpen={openUpdateMeterNumberModal}
          onClose={handleCloseUpdateMeterNumberModal}
          anchorElement={anchorEl}
          title="Actualizar número de medidor"
        >
          <ConnectionProvider>
            <ChangeMeterPage
              cadastralKeyProp={connectionData?.connectionId || ''}
              onSuccess={handleSuccessUpdateMeterNumberModal}
              onCancel={handleCloseUpdateMeterNumberModal}
            />
          </ConnectionProvider>
        </PopoverModal>
      )}

      {connectionData?.connectionId && (
        <>
          <ChangeConnectionStateModal
            isOpen={isChangeStateModalOpen}
            onClose={() => setIsChangeStateModalOpen(false)}
            connectionId={connectionData.connectionId}
            currentStatusName={
              connectionData.connectionStatus ? 'ACTIVA' : 'INACTIVA'
            }
            onSuccess={() => {
              refreshStateHistory();
            }}
          />
          <RevertStateHistoryModal
            isOpen={isRevertStateModalOpen}
            onClose={() => setIsRevertStateModalOpen(false)}
            connectionId={connectionData.connectionId}
            specificHistorialId={selectedRecordToRevert}
            onSuccess={() => {
              refreshStateHistory();
            }}
          />
        </>
      )}
    </>
  );
};
