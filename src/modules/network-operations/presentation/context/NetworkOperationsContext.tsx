import React, { createContext, useContext, useMemo, type ReactNode } from 'react';
import { GetNetworkMapGeoJsonUseCase } from '../../application/usecases/GetNetworkMapGeoJsonUseCase';
import { GetMapOverlayStateUseCase } from '../../application/usecases/GetMapOverlayStateUseCase';
import { SaveMapOverlayStateUseCase } from '../../application/usecases/SaveMapOverlayStateUseCase';
import { GetTankMonthlySummaryUseCase } from '../../application/usecases/GetTankMonthlySummaryUseCase';
import { GetTankConnectionsDetailUseCase } from '../../application/usecases/GetTankConnectionsDetailUseCase';
import { GetHydraulicMapGeoJsonUseCase } from '../../application/usecases/GetHydraulicMapGeoJsonUseCase';
import { GetHydraulicZoningGeoJsonUseCase } from '../../application/usecases/GetHydraulicZoningGeoJsonUseCase';
import { GetHydraulicZoningByIdUseCase } from '../../application/usecases/GetHydraulicZoningByIdUseCase';
import { GetAllHydraulicValvesGeoJsonUseCase } from '../../application/usecases/GetAllHydraulicValvesGeoJsonUseCase';
import { GetRegulatingValvesGeoJsonUseCase } from '../../application/usecases/GetRegulatingValvesGeoJsonUseCase';
import { GetControlValvesGeoJsonUseCase } from '../../application/usecases/GetControlValvesGeoJsonUseCase';
import { GetHydraulicValveByCodeUseCase } from '../../application/usecases/GetHydraulicValveByCodeUseCase';
import { GetNearbyHydraulicValvesUseCase } from '../../application/usecases/GetNearbyHydraulicValvesUseCase';
import { GetHydraulicSectorValvesSummaryUseCase } from '../../application/usecases/GetHydraulicSectorValvesSummaryUseCase';
import { GetValveAffectedConnectionsUseCase } from '../../application/usecases/GetValveAffectedConnectionsUseCase';
import { GetValveSimulationStateUseCase } from '../../application/usecases/GetValveSimulationStateUseCase';
import { ToggleValveClosureUseCase } from '../../application/usecases/ToggleValveClosureUseCase';
import { SimulateZoneClosureUseCase } from '../../application/usecases/SimulateZoneClosureUseCase';
import { ResetValveSimulationUseCase } from '../../application/usecases/ResetValveSimulationUseCase';
import { ComputeValveClosureImpactUseCase } from '../../application/usecases/ComputeValveClosureImpactUseCase';
import { NetworkOperationsRepositoryImpl } from '../../infrastructure/repositories/NetworkOperationsRepositoryImpl';
import { LocalStorageMapOverlayStateRepository } from '../../infrastructure/repositories/LocalStorageMapOverlayStateRepository';
import { TankAnalyticsRepositoryImpl } from '../../infrastructure/repositories/TankAnalyticsRepositoryImpl';
import { HydraulicGisRepositoryImpl } from '../../infrastructure/repositories/HydraulicGisRepositoryImpl';
import { LocalStorageValveSimulationStateRepository } from '../../infrastructure/repositories/LocalStorageValveSimulationStateRepository';

interface NetworkOperationsContextType {
  getNetworkMapGeoJsonUseCase: GetNetworkMapGeoJsonUseCase;
  getMapOverlayStateUseCase: GetMapOverlayStateUseCase;
  saveMapOverlayStateUseCase: SaveMapOverlayStateUseCase;
  getTankMonthlySummaryUseCase: GetTankMonthlySummaryUseCase;
  getTankConnectionsDetailUseCase: GetTankConnectionsDetailUseCase;
  getHydraulicMapGeoJsonUseCase: GetHydraulicMapGeoJsonUseCase;
  getHydraulicZoningGeoJsonUseCase: GetHydraulicZoningGeoJsonUseCase;
  getHydraulicZoningByIdUseCase: GetHydraulicZoningByIdUseCase;
  getAllHydraulicValvesGeoJsonUseCase: GetAllHydraulicValvesGeoJsonUseCase;
  getRegulatingValvesGeoJsonUseCase: GetRegulatingValvesGeoJsonUseCase;
  getControlValvesGeoJsonUseCase: GetControlValvesGeoJsonUseCase;
  getHydraulicValveByCodeUseCase: GetHydraulicValveByCodeUseCase;
  getNearbyHydraulicValvesUseCase: GetNearbyHydraulicValvesUseCase;
  getHydraulicSectorValvesSummaryUseCase: GetHydraulicSectorValvesSummaryUseCase;
  getValveAffectedConnectionsUseCase: GetValveAffectedConnectionsUseCase;
  getValveSimulationStateUseCase: GetValveSimulationStateUseCase;
  toggleValveClosureUseCase: ToggleValveClosureUseCase;
  simulateZoneClosureUseCase: SimulateZoneClosureUseCase;
  resetValveSimulationUseCase: ResetValveSimulationUseCase;
  computeValveClosureImpactUseCase: ComputeValveClosureImpactUseCase;
}

const NetworkOperationsContext =
  createContext<NetworkOperationsContextType | null>(null);

export const NetworkOperationsProvider: React.FC<{ children: ReactNode }> = ({
  children
}) => {
  const networkOperationsRepository = useMemo(
    () => new NetworkOperationsRepositoryImpl(),
    []
  );
  const mapOverlayStateRepository = useMemo(
    () => new LocalStorageMapOverlayStateRepository(),
    []
  );
  const tankAnalyticsRepository = useMemo(
    () => new TankAnalyticsRepositoryImpl(),
    []
  );
  const hydraulicGisRepository = useMemo(
    () => new HydraulicGisRepositoryImpl(),
    []
  );
  const valveSimulationStateRepository = useMemo(
    () => new LocalStorageValveSimulationStateRepository(),
    []
  );

  const value = useMemo<NetworkOperationsContextType>(() => {
    return {
      getNetworkMapGeoJsonUseCase: new GetNetworkMapGeoJsonUseCase(
        networkOperationsRepository
      ),
      getMapOverlayStateUseCase: new GetMapOverlayStateUseCase(
        mapOverlayStateRepository
      ),
      saveMapOverlayStateUseCase: new SaveMapOverlayStateUseCase(
        mapOverlayStateRepository
      ),
      getTankMonthlySummaryUseCase: new GetTankMonthlySummaryUseCase(
        tankAnalyticsRepository
      ),
      getTankConnectionsDetailUseCase: new GetTankConnectionsDetailUseCase(
        tankAnalyticsRepository
      ),
      getHydraulicMapGeoJsonUseCase: new GetHydraulicMapGeoJsonUseCase(
        hydraulicGisRepository
      ),
      getHydraulicZoningGeoJsonUseCase: new GetHydraulicZoningGeoJsonUseCase(
        hydraulicGisRepository
      ),
      getHydraulicZoningByIdUseCase: new GetHydraulicZoningByIdUseCase(
        hydraulicGisRepository
      ),
      getAllHydraulicValvesGeoJsonUseCase:
        new GetAllHydraulicValvesGeoJsonUseCase(hydraulicGisRepository),
      getRegulatingValvesGeoJsonUseCase: new GetRegulatingValvesGeoJsonUseCase(
        hydraulicGisRepository
      ),
      getControlValvesGeoJsonUseCase: new GetControlValvesGeoJsonUseCase(
        hydraulicGisRepository
      ),
      getHydraulicValveByCodeUseCase: new GetHydraulicValveByCodeUseCase(
        hydraulicGisRepository
      ),
      getNearbyHydraulicValvesUseCase: new GetNearbyHydraulicValvesUseCase(
        hydraulicGisRepository
      ),
      getHydraulicSectorValvesSummaryUseCase:
        new GetHydraulicSectorValvesSummaryUseCase(hydraulicGisRepository),
      getValveAffectedConnectionsUseCase:
        new GetValveAffectedConnectionsUseCase(hydraulicGisRepository),
      getValveSimulationStateUseCase: new GetValveSimulationStateUseCase(
        valveSimulationStateRepository
      ),
      toggleValveClosureUseCase: new ToggleValveClosureUseCase(
        valveSimulationStateRepository
      ),
      simulateZoneClosureUseCase: new SimulateZoneClosureUseCase(
        valveSimulationStateRepository
      ),
      resetValveSimulationUseCase: new ResetValveSimulationUseCase(
        valveSimulationStateRepository
      ),
      computeValveClosureImpactUseCase: new ComputeValveClosureImpactUseCase()
    };
  }, [
    networkOperationsRepository,
    mapOverlayStateRepository,
    tankAnalyticsRepository,
    hydraulicGisRepository,
    valveSimulationStateRepository
  ]);

  return (
    <NetworkOperationsContext.Provider value={value}>
      {children}
    </NetworkOperationsContext.Provider>
  );
};

export const useNetworkOperationsContext = () => {
  const context = useContext(NetworkOperationsContext);
  if (!context) {
    throw new Error(
      'useNetworkOperationsContext must be used within NetworkOperationsProvider'
    );
  }
  return context;
};
