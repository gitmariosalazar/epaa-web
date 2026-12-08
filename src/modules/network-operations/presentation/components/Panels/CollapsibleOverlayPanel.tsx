import React, { useId, type ReactNode } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import styles from './CollapsibleOverlayPanel.module.css';

export interface CollapsibleOverlayPanelProps {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
  icon?: ReactNode;
  minimizedSummary?: ReactNode;
  headerActions?: ReactNode;
  className?: string;
  bodyClassName?: string;
  expandLabel?: string;
  collapseLabel?: string;
  children: ReactNode;
}

/**
 * Reusable floating map overlay container with smooth maximize/minimize transitions.
 * Follows SRP (layout, accessibility & motion only) and OCP (extensible via slots).
 */
export const CollapsibleOverlayPanel: React.FC<
  CollapsibleOverlayPanelProps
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
