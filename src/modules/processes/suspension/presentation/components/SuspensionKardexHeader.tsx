import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ArrowLeft, History, RefreshCw } from 'lucide-react';

export interface SuspensionKardexHeaderProps {
  total: number;
  isLoading: boolean;
  onBack: () => void;
  onRefresh: () => void;
}

/**
 * SuspensionKardexHeader
 *
 * Pure presentational header rendered inside `PageLayout`'s anchored `header` slot.
 */
export const SuspensionKardexHeader: React.FC<SuspensionKardexHeaderProps> = ({
  total,
  isLoading,
  onBack,
  onRefresh
}) => {
  return (
    <header className="sp-kardex-header">
      <div className="sp-kardex-header__left">
        <Button
          size="xs"
          variant="dashed"
          onClick={onBack}
          leftIcon={<ArrowLeft size={14} />}
        >
          Volver
        </Button>
        <div className="sp-kardex-header__icon">
          <History size={20} />
        </div>
        <div className="sp-kardex-header__titles">
          <h1 className="sp-kardex-header__title">
            Kardex Histórico de Suspensiones ({total})
          </h1>
          <p className="sp-kardex-header__subtitle">
            Auditoría de suspensiones temporales (SUSPENDIDA_VOLUNTARIA) y
            definitivas (RETIRADA / CLAUSURADA) con respaldo digital
          </p>
        </div>
      </div>

      <div className="sp-kardex-header__actions">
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
