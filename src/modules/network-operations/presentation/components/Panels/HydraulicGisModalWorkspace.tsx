import React from 'react';
import styles from './HydraulicGisModalWorkspace.module.css';

export type HydraulicGisModalLayoutVariant = 'balanced' | 'sidebar-map';

export interface HydraulicGisModalWorkspaceProps {
  readonly layoutVariant?: HydraulicGisModalLayoutVariant;
  readonly primaryTitle: string;
  readonly primaryIcon?: React.ReactNode;
  readonly primaryBadge?: React.ReactNode;
  readonly primaryContent: React.ReactNode;
  readonly secondaryTitle: string;
  readonly secondaryIcon?: React.ReactNode;
  readonly secondaryBadge?: React.ReactNode;
  readonly secondaryAlert?: boolean;
  readonly secondaryContent: React.ReactNode;
}

/**
 * Reusable SRP two-column workspace layout used exclusively when a
 * Hydraulic GIS panel is opened in an XXL modal.
 */
export const HydraulicGisModalWorkspace: React.FC<
  HydraulicGisModalWorkspaceProps
> = ({
  layoutVariant = 'balanced',
  primaryTitle,
  primaryIcon,
  primaryBadge,
  primaryContent,
  secondaryTitle,
  secondaryIcon,
  secondaryBadge,
  secondaryAlert = false,
  secondaryContent
}) => {
  const isSidebarMap = layoutVariant === 'sidebar-map';

  return (
    <div
      className={`${styles.workspace} ${isSidebarMap ? styles.workspaceSidebarMap : ''}`.trim()}
    >
      <section className={styles.column}>
        <header className={styles.columnHeader}>
          <span className={styles.columnTitle}>
            {primaryIcon}
            {primaryTitle}
          </span>
          {primaryBadge !== undefined && (
            <span className={styles.columnBadge}>{primaryBadge}</span>
          )}
        </header>
        {primaryContent}
      </section>

      <section
        className={`${styles.column} ${isSidebarMap ? styles.columnMapCanvas : ''} ${secondaryAlert ? styles.columnAlert : ''}`.trim()}
      >
        <header className={styles.columnHeader}>
          <span
            className={`${styles.columnTitle} ${secondaryAlert ? styles.columnTitleAlert : ''}`.trim()}
          >
            {secondaryIcon}
            {secondaryTitle}
          </span>
          {secondaryBadge !== undefined && (
            <span
              className={`${styles.columnBadge} ${secondaryAlert ? styles.columnBadgeAlert : ''}`.trim()}
            >
              {secondaryBadge}
            </span>
          )}
        </header>
        {secondaryContent}
      </section>
    </div>
  );
};
