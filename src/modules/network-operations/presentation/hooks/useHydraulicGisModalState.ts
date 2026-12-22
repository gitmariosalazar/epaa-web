import { useCallback, useState } from 'react';
import type { HydraulicGisPanelId } from '../models/HydraulicGisPanelModal';

export interface UseHydraulicGisModalStateResult {
  readonly activeModal: HydraulicGisPanelId | null;
  readonly isModalOpen: (panelId: HydraulicGisPanelId) => boolean;
  readonly openModal: (panelId: HydraulicGisPanelId) => void;
  readonly closeModal: () => void;
  readonly toggleModal: (panelId: HydraulicGisPanelId) => void;
}

/**
 * Single Responsibility presentation hook that coordinates exclusive modal
 * visibility across the Hydraulic GIS tools (Simulation, Controls, Detail).
 */
export function useHydraulicGisModalState(
  initialModal: HydraulicGisPanelId | null = null
): UseHydraulicGisModalStateResult {
  const [activeModal, setActiveModal] = useState<HydraulicGisPanelId | null>(
    initialModal
  );

  const isModalOpen = useCallback(
    (panelId: HydraulicGisPanelId) => activeModal === panelId,
    [activeModal]
  );

  const openModal = useCallback((panelId: HydraulicGisPanelId) => {
    setActiveModal(panelId);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const toggleModal = useCallback((panelId: HydraulicGisPanelId) => {
    setActiveModal((current) => (current === panelId ? null : panelId));
  }, []);

  return {
    activeModal,
    isModalOpen,
    openModal,
    closeModal,
    toggleModal
  };
}
