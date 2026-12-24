import React, { useId, type ReactNode } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import styles from './CollapsibleMapOverlayPanel.module.css';

export interface CollapsibleMapOverlayPanelProps {
  readonly title: string;
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly icon?: ReactNode;
  readonly minimizedSummary?: ReactNode;
  readonly headerActions?: ReactNode;
  readonly className?: string;
  readonly bodyClassName?: string;
  readonly expandLabel?: string;
  readonly collapseLabel?: string;
  readonly children: ReactNode;
}

/**
 * Shared floating map overlay container with smooth maximize/minimize transitions.
 * Mirrors the visual language of the SCADA/Tanks map while keeping zero coupling
 * to any domain module (SRP + OCP).
 */
export const CollapsibleMapOverlayPanel: React.FC<
  CollapsibleMapOverlayPanelProps
> = ({
  title,
  isExpanded,
  onToggle,
  icon,
  minimizedSummary,
  headerActions,
  className = '',
  bodyClassName = '',
  expandLabel = `Maximizar ${title}`,
  collapseLabel = `Minimizar ${title}`,
  children
}) => {
  const contentId = useId();
  const actionLabel = isExpanded ? collapseLabel : expandLabel;

  return (
    <section
      className={`${styles.panel} ${!isExpanded ? styles.panelMinimized : ''} ${className}`.trim()}
      aria-label={title}
    >
      <div
        className={`${styles.header} ${isExpanded ? styles.headerExpanded : styles.headerMinimized}`}
      >
        <button
          type="button"
          className={styles.titleTrigger}
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-controls={contentId}
          title={actionLabel}
        >
          {icon && (
            <span
              className={`${styles.icon} ${!isExpanded ? styles.iconMinimized : ''}`.trim()}
            >
              {icon}
            </span>
          )}
          <h3 className={styles.title}>{title}</h3>
          {minimizedSummary && (
            <span
              className={`${styles.badge} ${!isExpanded ? styles.badgeVisible : styles.badgeHidden}`.trim()}
              aria-hidden={isExpanded}
            >
              {minimizedSummary}
            </span>
          )}
        </button>

        <div className={styles.actions}>
          {headerActions}
          <button
            type="button"
            className={styles.toggleButton}
            onClick={onToggle}
            aria-expanded={isExpanded}
            aria-controls={contentId}
            aria-label={actionLabel}
            title={actionLabel}
          >
            <span className={styles.toggleIconStack} aria-hidden="true">
              <span
                className={`${styles.toggleIcon} ${isExpanded ? styles.toggleIconActive : styles.toggleIconInactive}`}
              >
                <Minimize2 size={14} />
              </span>
              <span
                className={`${styles.toggleIcon} ${!isExpanded ? styles.toggleIconActive : styles.toggleIconInactive}`}
              >
                <Maximize2 size={14} />
              </span>
            </span>
          </button>
        </div>
      </div>

      <div
        id={contentId}
        className={`${styles.bodyCollapse} ${!isExpanded ? styles.bodyCollapseMinimized : ''}`.trim()}
        aria-hidden={!isExpanded}
        inert={!isExpanded}
      >
        <div className={styles.bodyInner}>
          <div className={`${styles.body} ${bodyClassName}`.trim()}>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};
