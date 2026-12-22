/**
 * SolicitudDetailHeader — Reusable Header Component
 *
 * SRP: Renderiza la barra superior de navegación, metadatos y acción de actualización
 *      para vistas de detalle de solicitudes/expedientes.
 * ISP: Depende únicamente de `SolicitudHeaderInfo` (4 campos mínimos) en lugar de todo el modelo.
 * OCP: Extensible mediante `titlePrefix`, `formatAnalystName` y `extraActions` sin modificar el componente.
 */
import React from 'react';
import { ArrowLeft, RotateCcw, User } from 'lucide-react';
import { GiMatterStates } from 'react-icons/gi';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Divider } from '@/shared/presentation/components/divider/Divider';
import '../../styles/SolicitudDetailHeader.css';

export interface SolicitudHeaderInfo {
  solicitudNumero: string;
  fechaSolicitud?: Date | string | null;
  analistaUsername?: string | null;
  estado: string;
}

export interface SolicitudDetailHeaderProps {
  solicitud: SolicitudHeaderInfo;
  onBack: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  titlePrefix?: string;
  formatAnalystName?: (username: string) => string;
  extraActions?: React.ReactNode;
}

const formatCreationDate = (value?: Date | string | null): string => {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const SolicitudDetailHeader: React.FC<SolicitudDetailHeaderProps> = ({
  solicitud,
  onBack,
  onRefresh,
  isRefreshing = false,
  titlePrefix = 'Expediente',
  formatAnalystName,
  extraActions
}) => {
  const fechaStr = formatCreationDate(solicitud.fechaSolicitud);
  const analystLabel = solicitud.analistaUsername
    ? formatAnalystName
      ? formatAnalystName(solicitud.analistaUsername)
      : solicitud.analistaUsername
    : null;

  return (
    <div className="sol-detail-header-nav">
      <Button
        variant="dashed"
        size="xs"
        leftIcon={<ArrowLeft size={16} />}
        onClick={onBack}
      >
        Volver
      </Button>

      <div className="sol-detail-header-nav__info">
        <h2 className="sol-detail-header-nav__title">
          {titlePrefix}: {solicitud.solicitudNumero}
        </h2>
        <span className="sol-detail-header-nav__subtitle">
          Creado el {fechaStr}
        </span>
      </div>

      <Divider orientation="vertical" variant="dashed" />

      <div className="sol-detail-header-nav__info">
        <div className="sol-detail-header-nav__analist">
          <p className="sol-detail-header-nav__analist__label">
            Analista Asignado:
          </p>
          {analystLabel ? (
            <ColorChip
              label={analystLabel}
              variant="ghost"
              size="sm"
              color="green"
              icon={<User size={16} />}
              borderRadius={4}
            />
          ) : (
            <ColorChip
              label="Sin asignar"
              variant="ghost"
              size="sm"
              color="red"
              icon={<User size={16} />}
              borderRadius={4}
            />
          )}
        </div>

        <div className="sol-detail-header-nav__analist">
          <p className="sol-detail-header-nav__analist__label">Estado:</p>
          <ColorChip
            label={solicitud.estado}
            variant="ghost"
            size="sm"
            color="gray"
            icon={<GiMatterStates size={16} />}
            borderRadius={4}
          />
        </div>
      </div>

      {(extraActions || onRefresh) && (
        <div className="btn-refresh-absolute">
          {extraActions}
          {onRefresh && (
            <Button
              variant="dashed"
              size="sm"
              color="indigo"
              leftIcon={<RotateCcw size={16} />}
              isLoading={isRefreshing}
              onClick={onRefresh}
            >
              Actualizar
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
