import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ArrowLeft, History, RefreshCw } from 'lucide-react';

export interface OwnerKardexHeaderProps {
  total: number;
  hasSearched: boolean;
  isLoading: boolean;
  onBack: () => void;
  onRefresh: () => void;
}

/**
 * OwnerKardexHeader
 *
 * Pure presentational header rendered inside `PageLayout`'s anchored `header` slot.
 */
export const OwnerKardexHeader: React.FC<OwnerKardexHeaderProps> = ({
  total,
  hasSearched,
  isLoading,
  onBack,
  onRefresh
}) => {
  return (
    <header className="op-kardex-header">
      <div className="op-kardex-header__left">
        <Button
          size="xs"
          variant="dashed"
          onClick={onBack}
          leftIcon={<ArrowLeft size={14} />}
        >
          Volver
        </Button>
        <div className="op-kardex-header__icon">
          <History size={20} />
        </div>
        <div className="op-kardex-header__titles">
          <h1 className="op-kardex-header__title">
            Kardex Histórico de Propietarios{hasSearched ? ` (${total})` : ''}
          </h1>
          <p className="op-kardex-header__subtitle">
            Auditoría forense de titularidad en{' '}
            <code>public.propietario_acometida</code> con respaldos digitales
            en <code>documents.documento</code>
          </p>
        </div>
      </div>

      {hasSearched && (
        <div className="op-kardex-header__actions">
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
      )}
    </header>
  );
};
