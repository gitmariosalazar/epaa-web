import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  IdCard,
  User,
  MapPin,
  Gauge,
  Hash,
  Phone,
  Mail,
  Info,
  Layers,
  BookOpen
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import '@/modules/readings/presentation/styles/create-reading.css';
import { ConnectionStateChip } from '@/shared/presentation/components/chip/ConnectionStateChip';
import { GrStatusUnknown } from 'react-icons/gr';
import type { ConnectionAndPropertyResponse } from '@/modules/connections/service-connections/domain/models/Connection';

interface AdditionalInfoAccordionProps {
  connection: ConnectionAndPropertyResponse | null;
}

/**
 * AdditionalInfoAccordion
 *
 * SOLID Principles:
 * - SRP: Renders detailed metadata and customer information for the selected acometida.
 * - ISP: Consumes only the selected connection entity, decoupled from reading domain.
 */
export const AdditionalInfoAccordion: React.FC<AdditionalInfoAccordionProps> = ({
  connection
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(true);

  if (!connection) return null;

  const clientName =
    connection.person
      ? `${connection.person.firstName || ''} ${connection.person.lastName || ''}`.trim()
      : connection.company
      ? connection.company.businessName || connection.company.commercialName || '—'
      : connection.clientId || '—';

  const cardId =
    connection.person?.personId ||
    connection.company?.ruc ||
    connection.clientId ||
    '—';

  const meterNumber =
    connection.connectionMeterNumberCurrent ||
    connection.connectionMeterNumber ||
    connection.connectionMeterNumberPreview ||
    '—';

  const address =
    connection.connectionAddress ||
    connection.property?.propertyAddress ||
    '—';

  const rateName = connection.connectionRateName || '—';
  const sector = connection.connectionSector ?? '—';
  const account = connection.connectionAccount ?? '—';

  const phonesList =
    connection.person?.phones?.map((p) => p.numero).filter(Boolean) ||
    connection.company?.phones?.map((p) => p.numero).filter(Boolean) ||
    [];
  const phones = phonesList.length > 0 ? phonesList.join(', ') : '—';

  const emailsList =
    connection.person?.emails?.map((e) => e.email).filter(Boolean) ||
    connection.company?.emails?.map((e) => e.email).filter(Boolean) ||
    [];
  const emails = emailsList.length > 0 ? emailsList.join(', ') : '—';

  const connectionStateName = connection.connectionStatus;

  return (
    <div className="ai-wrapper">
      {/* ── Header ── */}
      <div className="ai-header" onClick={() => setIsOpen(!isOpen)}>
        <div className="ai-header-left">
          <span className="ai-header-icon-wrap">
            <Info size={15} />
          </span>
          <span className="ai-header-title">
            {t(
              `Información adicional de la acometida (Usuario: ${clientName || '—'})`
            )}
          </span>
        </div>
        <span className="ai-chevron">
          {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </div>

      {/* ── Body ── */}
      {isOpen && (
        <div className="ai-body">
          {/* Info grid */}
          <div className="ai-info-grid">
            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <IdCard size={14} />
                </span>
                <span className="ai-info-label">
                  {t('readings.additionalInfo.cardId', 'Cédula / RUC')}
                </span>
              </div>
              <span className="ai-info-value">{cardId}</span>
            </div>

            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <Gauge size={14} />
                </span>
                <span className="ai-info-label">
                  {t('readings.additionalInfo.meterNumber', 'N.° Medidor')}
                </span>
              </div>
              <span className="ai-info-value">{meterNumber}</span>
            </div>

            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <User size={14} />
                </span>
                <span className="ai-info-label">
                  {t('readings.additionalInfo.owner', 'Titular')}
                </span>
              </div>
              <span className="ai-info-value">{clientName}</span>
            </div>

            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <MapPin size={14} />
                </span>
                <span className="ai-info-label">
                  {t('readings.additionalInfo.address', 'Dirección')}
                </span>
              </div>
              <span className="ai-info-value">{address}</span>
            </div>

            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <Hash size={14} />
                </span>
                <span className="ai-info-label">Tarifa</span>
              </div>
              <span className="ai-info-value">{rateName}</span>
            </div>

            {/* Sector + Cuenta en una sola celda */}
            <div className="ai-info-cell ai-info-cell--split">
              <div className="ai-split-col">
                <div className="ai-period-title">
                  <span className="ai-info-icon">
                    <Layers size={14} />
                  </span>
                  <span className="ai-info-label">Sector</span>
                </div>
                <span className="ai-info-value">{sector}</span>
              </div>
              <div className="ai-split-divider" />
              <div className="ai-split-col">
                <div className="ai-period-title">
                  <span className="ai-info-icon">
                    <BookOpen size={14} />
                  </span>
                  <span className="ai-info-label">Cuenta</span>
                </div>
                <span className="ai-info-value">{account}</span>
              </div>
            </div>

            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <Phone size={14} />
                </span>
                <span className="ai-info-label">Teléfonos</span>
              </div>
              <span className="ai-info-value">
                {phones.trim().length > 3 && phones !== '—'
                  ? phones
                  : 'No registrado'}
              </span>
            </div>

            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <Mail size={14} />
                </span>
                <span className="ai-info-label">Correos</span>
              </div>
              <span className="ai-info-value">
                {emails.trim().length > 3 && emails !== '—'
                  ? emails
                  : 'No registrado'}
              </span>
            </div>

            <div className="ai-info-cell">
              <div className="ai-period-title">
                <span className="ai-info-icon">
                  <GrStatusUnknown size={14} />
                </span>
                <span className="ai-info-label">Estado acometida</span>
              </div>
              <div className="ai-info-value">
                {connectionStateName ? (
                  <ConnectionStateChip
                    statusName={connectionStateName}
                    size="sm"
                    variant="soft"
                  />
                ) : (
                  '—'
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
