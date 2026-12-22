// ============================================================
// Navigation Hook — WP Management Portal
// Defines the sidebar navigation sections for the management portal.
// Clean Architecture: Delegated configuration to modular files.
// ============================================================

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { NavSection } from '@/shared/domain/models/Navigation';
import { getGeneralSection } from './navigation/sections/generalSection';
import { getAdministrationSection } from './navigation/sections/administrationSection';
import { getCustomersSection } from './navigation/sections/customersSection';
import { getCatastrosSection } from './navigation/sections/catastrosSection';
import { getContabilidadSection } from './navigation/sections/contabilidadSection';
import { getLecturasSection } from './navigation/sections/lecturasSection';
import { getRecoleccionSection } from './navigation/sections/recoleccionSection';
import { getPropiedadesSection } from './navigation/sections/propiedadesSection';
import { getTramitesSection } from './navigation/sections/tramitesSection';
import { getNetworkOperationsSection } from './navigation/sections/network-operations';
import { getIncidentsSection } from './navigation/sections/incidentsSection';

export const useNavigation = (): NavSection[] => {
  const { t, i18n } = useTranslation();

  return useMemo(
    () => [
      getGeneralSection(t),
      getAdministrationSection(t),
      getCustomersSection(t),
      getCatastrosSection(t),
      getIncidentsSection(t),
      getContabilidadSection(),
      getLecturasSection(),
      getRecoleccionSection(),
      getPropiedadesSection(t),
      getTramitesSection(),
      getNetworkOperationsSection()
    ],
    // Rebuild only when the active language changes (keeps icon/item references stable)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language]
  );
};
