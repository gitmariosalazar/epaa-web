import React, { useState } from 'react';
import { Filter, X } from 'lucide-react';
import { CollapsibleOverlayPanel } from '../Panels/CollapsibleOverlayPanel';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';

export interface TankOption {
  name: string;
  count: number;
}

export interface ScadaMapFilterProps {
  tankOptions: TankOption[];
  activeTankFilter: string | null;
  totalConnectionsCount: number;
  visibleConnectionsCount: number;
  plantsCount: number;
  theme: 'light' | 'dark';
  onFilterChange: (tank: string | null) => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

/**
 * Presentation component dedicated exclusively to displaying the interactive
 * collapsible tank filter control on top of the SCADA Map. (Single Responsibility Principle)
 */
export const ScadaMapFilter: React.FC<ScadaMapFilterProps> = ({
  tankOptions,
  activeTankFilter,
  totalConnectionsCount,
  visibleConnectionsCount,
  plantsCount,
  theme,
  onFilterChange,
  isExpanded,
  onToggleExpand
}) => {
  const [internalExpanded, setInternalExpanded] = useState(true);
  const expanded = isExpanded !== undefined ? isExpanded : internalExpanded;
  const handleToggle =
    onToggleExpand ?? (() => setInternalExpanded((prev) => !prev));

  const minimizedSummary = activeTankFilter
    ? `${activeTankFilter} (${visibleConnectionsCount})`
    : 'Vista general';

  return (
    <div
      className={`scada-floating-filter-anchor ${theme === 'dark' ? 'dark' : ''}`}
    >
      <CollapsibleOverlayPanel
        title="Filtro de Red"
        icon={<Filter size={15} />}
        isExpanded={expanded}
        onToggle={handleToggle}
        className={
          expanded
            ? 'scada-floating-filter-expanded'
            : 'scada-floating-filter-minimized'
        }
        minimizedSummary={minimizedSummary}
        expandLabel="Maximizar filtro de red hidráulica"
        collapseLabel="Minimizar filtro de red hidráulica"
        headerActions={
          activeTankFilter ? (
            <Tooltip content={"Vista general"} position="top" followCursor={false}>
              <Button
                type="button"
                onClick={() => onFilterChange(null)}
                leftIcon={<X size={13} />}
                size='xs'
                variant='dashed'
                color='red'
                circle
              >
              </Button>
            </Tooltip>
          ) : undefined
        }
      >
        <div className="filter-select-wrapper">
          <Select
            value={activeTankFilter || ''}
            onChange={(e) => onFilterChange(e.target.value || null)}
            aria-label="Filtrar red por tanque de reserva"
          >
            <option value="">
              🌐 Vista general (selecciona una planta)
            </option>
            {tankOptions.map((tank) => (
              <option key={tank.name} value={tank.name}>
                🛢️ {tank.name} ({tank.count} acometidas)
              </option>
            ))}
          </Select>
        </div>

        <div className="filter-meta">
          <span
            className="filter-badge plant-badge"
            title="Plantas de Tratamiento visibles"
          >
            🏭 {plantsCount} {plantsCount === 1 ? 'Planta' : 'Plantas'}
          </span>
          {activeTankFilter ? (
            <span
              className="filter-badge connection-badge"
              title="Acometidas actualmente visibles para el tanque seleccionado"
            >
              🏠 {visibleConnectionsCount} Acometidas
            </span>
          ) : (
            <span
              className="filter-badge connection-hint-badge"
              title={`Total en red: ${totalConnectionsCount} acometidas. Selecciona un tanque para visualizarlas sin sobrecargar el mapa.`}
            >
              🏠 Elige un tanque/planta para ver acometidas
            </span>
          )}
        </div>
      </CollapsibleOverlayPanel>
    </div>
  );
};
