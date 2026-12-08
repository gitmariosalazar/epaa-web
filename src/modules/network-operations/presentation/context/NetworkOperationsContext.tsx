import React, { createContext, useContext, useMemo, type ReactNode } from 'react';
import { GetNetworkMapGeoJsonUseCase } from '../../application/usecases/GetNetworkMapGeoJsonUseCase';
import { GetMapOverlayStateUseCase } from '../../application/usecases/GetMapOverlayStateUseCase';
import { SaveMapOverlayStateUseCase } from '../../application/usecases/SaveMapOverlayStateUseCase';
import { NetworkOperationsRepositoryImpl } from '../../infrastructure/repositories/NetworkOperationsRepositoryImpl';
import { LocalStorageMapOverlayStateRepository } from '../../infrastructure/repositories/LocalStorageMapOverlayStateRepository';

interface NetworkOperationsContextType {
  getNetworkMapGeoJsonUseCase: GetNetworkMapGeoJsonUseCase;
  getMapOverlayStateUseCase: GetMapOverlayStateUseCase;
  saveMapOverlayStateUseCase: SaveMapOverlayStateUseCase;
}

const NetworkOperationsContext = createContext<NetworkOperationsContextType | null>(null);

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

  const value = useMemo<NetworkOperationsContextType>(() => {
    return {
      getNetworkMapGeoJsonUseCase: new GetNetworkMapGeoJsonUseCase(networkOperationsRepository),
      getMapOverlayStateUseCase: new GetMapOverlayStateUseCase(mapOverlayStateRepository),
      saveMapOverlayStateUseCase: new SaveMapOverlayStateUseCase(mapOverlayStateRepository)
    };
  }, [networkOperationsRepository, mapOverlayStateRepository]);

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
