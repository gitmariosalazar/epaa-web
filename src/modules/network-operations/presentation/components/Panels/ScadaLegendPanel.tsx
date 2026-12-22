import React, { useMemo } from 'react';
import { Layers } from 'lucide-react';
import type {
  MapLegendGroup,
  MapLegendItem
} from '../../../domain/models/MapLegendItem';
import { CollapsibleOverlayPanel } from './CollapsibleOverlayPanel';
import styles from './ScadaLegendPanel.module.css';
import { truncateText } from '@/shared/utils/text/truncate-text';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';

export interface ScadaLegendPanelProps {
  groups: readonly MapLegendGroup[];
  isExpanded: boolean;
  onToggle: () => void;
}

const LegendSymbol: React.FC<{ item: MapLegendItem }> = ({ item }) => {
  if (item.symbolType === 'dot') {
    return (
      <span
        className={styles.symbolDot}
        style={{ backgroundColor: item.colorHex }}
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      className={styles.symbolLine}
      style={{ backgroundColor: item.colorHex }}
      aria-hidden="true"
    />
  );
};

/**
 * Presentation component dedicated exclusively to rendering the collapsible
 * EPAA network symbology legend. Depends on domain legend groups (DIP + OCP).
 */
export const ScadaLegendPanel: React.FC<ScadaLegendPanelProps> = ({
  groups,
  isExpanded,
  onToggle
}) => {
  const previewColors = useMemo(
    () =>
      groups
        .flatMap((group) => group.items)
        .slice(0, 5)
        .map((item) => ({ id: item.id, colorHex: item.colorHex })),
    [groups]
  );

  return (
    <div className={styles.legendWrapper}>
      <CollapsibleOverlayPanel
        title="Leyenda de Red"
        icon={<Layers size={15} />}
        isExpanded={isExpanded}
        onToggle={onToggle}
        className={
          isExpanded ? styles.legendPanelExpanded : styles.legendPanelMinimized
        }
        bodyClassName={styles.legendBody}
        expandLabel="Maximizar leyenda de red"
        collapseLabel="Minimizar leyenda de red"
        minimizedSummary={
          <span className={styles.minimizedSwatches} aria-hidden="true">
            {previewColors.map((swatch) => (
              <span
                key={swatch.id}
                className={styles.swatchDot}
                style={{ backgroundColor: swatch.colorHex }}
              />
            ))}
          </span>
        }
      >
        <div className={styles.groupsGrid}>
          {groups.map((group) => (
            <div key={group.category} className={styles.groupColumn}>
              <Tooltip content={group.title} followCursor={false}>
                <div className={styles.groupTitle}>
                  {truncateText(group.title, 20)}
                </div>
              </Tooltip>
              <ul className={styles.itemsList}>
                {group.items.map((item) => (
                  <li key={item.id} className={styles.legendRow}>
                    <LegendSymbol item={item} />
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </CollapsibleOverlayPanel>
    </div>
  );
};
