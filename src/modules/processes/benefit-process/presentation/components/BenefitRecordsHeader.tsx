import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ArrowLeft, Award, RefreshCw } from 'lucide-react';

export interface BenefitRecordsHeaderProps {
  total: number;
  isLoading: boolean;
  onBackToRequests: () => void;
  onRefresh: () => void;
}

/**
 * BenefitRecordsHeader
 *
 * Pure presentational header rendered inside `PageLayout`'s anchored `header` slot.
 * SOLID (SRP + DIP): Zero router or context coupling; emits navigation/refresh intents.
 */
export const BenefitRecordsHeader: React.FC<BenefitRecordsHeaderProps> = ({
  total,
  isLoading,
  onBackToRequests,
  onRefresh
}) => {
  return (
    <header className="bp-records-header">
      <div className="bp-records-header__left">
        <Button
          size="xs"
          variant="dashed"
          onClick={onBackToRequests}
          leftIcon={<ArrowLeft size={14} />}
        >
          Solicitudes
        </Button>
        <div className="bp-records-header__icon">
          <Award size={20} />
        </div>
        <div className="bp-records-header__titles">
          <h1 className="bp-records-header__title">
            Padrón e Historial de Beneficios ({total})
          </h1>
          <p className="bp-records-header__subtitle">
            Registros oficiales en <code>public.acometida_beneficio</code>{' '}
            (Tercera Edad y Discapacidad)
          </p>
        </div>
      </div>

      <div className="bp-records-header__actions">
        <Button
          size="xs"
          variant="dashed"
          isLoading={isLoading}
          onClick={onRefresh}
          leftIcon={<RefreshCw size={14} />}
        >
          Actualizar
        </Button>
      </div>
    </header>
  );
};
