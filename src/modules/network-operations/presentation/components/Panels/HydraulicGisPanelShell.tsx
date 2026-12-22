import React from 'react';
import { SquareArrowOutUpRight } from 'lucide-react';
import { Modal, type ModalProps } from '@/shared/presentation/components/Modal/Modal';
import { CollapsibleOverlayPanel } from './CollapsibleOverlayPanel';
import styles from './HydraulicGisPanelShell.module.css';

export interface HydraulicGisPanelShellProps {
  readonly title: string;
  readonly modalDescription?: string;
  readonly icon?: React.ReactNode;
  readonly modalIcon?: React.ReactNode;
  readonly modalHeaderColor?: ModalProps['headerColor'];
  readonly modalSize?: ModalProps['size'];
  readonly modalHeight?: ModalProps['height'];
  readonly modalMaxHeight?: ModalProps['maxHeight'];
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly isModalOpen?: boolean;
  readonly onOpenModal?: () => void;
  readonly onCloseModal?: () => void;
  readonly openModalLabel?: string;
  readonly overlayClassName?: string;
  readonly minimizedSummary?: React.ReactNode;
  readonly expandLabel?: string;
  readonly collapseLabel?: string;
  readonly headerActions?: React.ReactNode;
  readonly modalFooter?: React.ReactNode;
  readonly children: React.ReactNode;
}

/**
 * Open/Closed presentation adapter that renders a Hydraulic GIS panel as its
 * standard CollapsibleOverlayPanel with an optional header action to pop it
 * out into a spacious, scrollable portal Modal on demand.
 */
export const HydraulicGisPanelShell: React.FC<HydraulicGisPanelShellProps> = ({
  title,
  modalDescription,
  icon,
  modalIcon,
  modalHeaderColor = 'default',
  modalSize = 'xxl',
  modalHeight = '95vh',
  modalMaxHeight = '95vh',
  isExpanded,
  onToggle,
  isModalOpen = false,
  onOpenModal,
  onCloseModal,
  openModalLabel,
  overlayClassName,
  minimizedSummary,
  expandLabel,
  collapseLabel,
  headerActions,
  modalFooter,
  children
}) => {
  if (isModalOpen) {
    return (
      <Modal
        isOpen
        onClose={onCloseModal ?? onToggle}
        title={title}
        description={modalDescription}
        icon={modalIcon ?? icon}
        headerColor={modalHeaderColor}
        headerActions={headerActions}
        size={modalSize}
        height={modalHeight}
        maxHeight={modalMaxHeight}
        footer={modalFooter}
      >
        <div className={styles.modalBodyStack}>{children}</div>
      </Modal>
    );
  }

  const resolvedOpenModalLabel = openModalLabel ?? `Abrir ${title} en modal`;

  const combinedHeaderActions =
    headerActions || onOpenModal ? (
      <>
        {headerActions}
        {onOpenModal && (
          <button
            type="button"
            className={`${styles.modalLaunchBtn} ${!isExpanded ? styles.modalLaunchBtnMinimized : ''}`.trim()}
            onClick={(event) => {
              event.stopPropagation();
              onOpenModal();
            }}
            aria-label={resolvedOpenModalLabel}
            title={resolvedOpenModalLabel}
          >
            <SquareArrowOutUpRight size={13} aria-hidden="true" />
          </button>
        )}
      </>
    ) : undefined;

  return (
    <CollapsibleOverlayPanel
      title={title}
      icon={icon}
      isExpanded={isExpanded}
      onToggle={onToggle}
      className={overlayClassName}
      minimizedSummary={minimizedSummary}
      expandLabel={expandLabel}
      collapseLabel={collapseLabel}
      headerActions={combinedHeaderActions}
    >
      {children}
    </CollapsibleOverlayPanel>
  );
};
