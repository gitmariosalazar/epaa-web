import React, { useMemo } from 'react';
import { Layers } from 'lucide-react';
import { HiOutlineLocationMarker } from 'react-icons/hi';
import {
  ConnectionLegendSymbolType,
  type ConnectionMapLegendGroup,
  type ConnectionMapLegendItem
} from '../../../../domain/models/ConnectionMapLegend';
import { CollapsibleMapOverlayPanel } from '@/shared/presentation/components/MapOverlay/CollapsibleMapOverlayPanel';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { truncateText } from '@/shared/utils/text/truncate-text';
import styles from './ConnectionMapLegendPanel.module.css';

export interface ConnectionMapLegendPanelProps {
  readonly groups: readonly ConnectionMapLegendGroup[];
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly title?: string;
  readonly expandLabel?: string;
  readonly collapseLabel?: string;
}

/**
 * Pure presentation sub-component rendering each legend symbol in sync with
 * the existing MapMarker styles without altering MapMarker itself (SRP + OCP).
 */
const ConnectionLegendSymbol: React.FC<{
  readonly item: ConnectionMapLegendItem;
}> = ({ item }) => {
  switch (item.symbolType) {
    case ConnectionLegendSymbolType.PIN:
      return (
        <span
          className={styles.symbolPin}
          style={{ color: item.colorHex }}
          aria-hidden="true"
        >
          <HiOutlineLocationMarker size={17} />
        </span>
      );

    case ConnectionLegendSymbolType.PULSE_DOT:
      return (
        <span
          className={styles.symbolPulseDot}
          style={{
            backgroundColor: item.colorHex,
            boxShadow: `0 0 0 3px ${item.colorHex}33`
          }}
          aria-hidden="true"
        />
      );

    case ConnectionLegendSymbolType.RING:
      return (
        <span
          className={styles.symbolRing}
          style={{
            borderColor: item.colorHex,
            backgroundColor: `${item.colorHex}26`
          }}
          aria-hidden="true"
        />
      );

    case ConnectionLegendSymbolType.DOT:
    default:
      return (
        <span
          className={styles.symbolDot}
          style={{ backgroundColor: item.colorHex }}
          aria-hidden="true"
        />
      );
  }
};

/**
 * Presentation component dedicated exclusively to rendering the collapsible
 * Service Connections Map symbology legend. Depends only on domain legend
 * contracts (DIP + OCP).
 */
export const ConnectionMapLegendPanel: React.FC<
  ConnectionMapLegendPanelProps
> = ({
  groups,
  isExpanded,
  onToggle,
  title = 'Leyenda de Acometidas',
  expandLabel = 'Maximizar leyenda de acometidas',
  collapseLabel = 'Minimizar leyenda de acometidas'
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
      <CollapsibleMapOverlayPanel
        title={title}
        icon={<Layers size={15} />}
        isExpanded={isExpanded}
        onToggle={onToggle}
        className={
          isExpanded ? styles.legendPanelExpanded : styles.legendPanelMinimized
        }
        bodyClassName={styles.legendBody}
        expandLabel={expandLabel}
        collapseLabel={collapseLabel}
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
                  {truncateText(group.title, 22)}
                </div>
              </Tooltip>
              <ul className={styles.itemsList}>
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className={styles.legendRow}
                    title={item.description}
                  >
                    <div className={styles.legendRowMain}>
                      <ConnectionLegendSymbol item={item} />
                      <span className={styles.legendLabel}>{item.label}</span>
                    </div>
                    {item.count !== undefined && (
                      <span
                        className={styles.countBadge}
                        style={{
                          color: item.colorHex,
                          backgroundColor: `${item.colorHex}1A`
                        }}
                      >
                        {item.count.toLocaleString()}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </CollapsibleMapOverlayPanel>
    </div>
  );
};
