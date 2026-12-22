import { useCallback, useMemo, useState } from 'react';
import type { HydraulicMapGeoJsonResponse } from '../../domain/models/HydraulicGis';
import type {
  MapDisplayMode,
  ValveClosureSimulationImpact,
  ValveSimulationState
} from '../../domain/models/HydraulicSimulation';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

export interface HydraulicSimulationViewModelState {
  readonly mapDisplayMode: MapDisplayMode;
  readonly isSimulationMode: boolean;
  readonly closedValveCodes: ReadonlySet<string>;
  readonly simulationImpact: ValveClosureSimulationImpact;
  readonly setMapDisplayMode: (mode: MapDisplayMode) => void;
  readonly toggleSimulationMode: () => void;
  readonly toggleValveClosure: (valveCode: string) => void;
  readonly closeValve: (valveCode: string) => void;
  readonly openValve: (valveCode: string) => void;
  readonly closeZoneValves: (zoneId: number) => void;
  readonly openZoneValves: (zoneId: number) => void;
  readonly openAllValves: () => void;
  readonly isValveClosed: (valveCode: string) => boolean;
}

export function useHydraulicSimulationViewModel(
  hydraulicMapData: HydraulicMapGeoJsonResponse | null
): HydraulicSimulationViewModelState {
  const {
    getValveSimulationStateUseCase,
    toggleValveClosureUseCase,
    simulateZoneClosureUseCase,
    resetValveSimulationUseCase,
    computeValveClosureImpactUseCase
  } = useNetworkOperationsContext();

  const [mapDisplayMode, setMapDisplayMode] = useState<MapDisplayMode>('all');
  const [simulationState, setSimulationState] = useState<ValveSimulationState>(
    () => getValveSimulationStateUseCase.execute()
  );

  const simulationImpact = useMemo<ValveClosureSimulationImpact>(
    () =>
      computeValveClosureImpactUseCase.execute(
        hydraulicMapData?.features ?? [],
        simulationState.closedValveCodes
      ),
    [
      computeValveClosureImpactUseCase,
      hydraulicMapData,
      simulationState.closedValveCodes
    ]
  );

  const toggleSimulationMode = useCallback(() => {
    setSimulationState((prev) =>
      resetValveSimulationUseCase.setSimulationMode(
        prev,
        !prev.isSimulationMode
      )
    );
  }, [resetValveSimulationUseCase]);

  const toggleValveClosure = useCallback(
    (valveCode: string) => {
      setSimulationState((prev) =>
        toggleValveClosureUseCase.execute({
          currentState: prev,
          valveCode
        })
      );
    },
    [toggleValveClosureUseCase]
  );

  const closeValve = useCallback(
    (valveCode: string) => {
      setSimulationState((prev) =>
        toggleValveClosureUseCase.execute({
          currentState: prev,
          valveCode,
          targetStatus: 'closed'
        })
      );
    },
    [toggleValveClosureUseCase]
  );

  const openValve = useCallback(
    (valveCode: string) => {
      setSimulationState((prev) =>
        toggleValveClosureUseCase.execute({
          currentState: prev,
          valveCode,
          targetStatus: 'open'
        })
      );
    },
    [toggleValveClosureUseCase]
  );

  const closeZoneValves = useCallback(
    (zoneId: number) => {
      setSimulationState((prev) =>
        simulateZoneClosureUseCase.execute({
          currentState: prev,
          features: hydraulicMapData?.features ?? [],
          zoneId,
          targetStatus: 'closed'
        })
      );
    },
    [hydraulicMapData, simulateZoneClosureUseCase]
  );

  const openZoneValves = useCallback(
    (zoneId: number) => {
      setSimulationState((prev) =>
        simulateZoneClosureUseCase.execute({
          currentState: prev,
          features: hydraulicMapData?.features ?? [],
          zoneId,
          targetStatus: 'open'
        })
      );
    },
    [hydraulicMapData, simulateZoneClosureUseCase]
  );

  const openAllValves = useCallback(() => {
    setSimulationState((prev) =>
      resetValveSimulationUseCase.execute(prev.isSimulationMode)
    );
  }, [resetValveSimulationUseCase]);

  const isValveClosed = useCallback(
    (valveCode: string): boolean =>
      simulationImpact.closedValveCodes.has(valveCode.trim().toUpperCase()),
    [simulationImpact.closedValveCodes]
  );

  return {
    mapDisplayMode,
    isSimulationMode: simulationState.isSimulationMode,
    closedValveCodes: simulationImpact.closedValveCodes,
    simulationImpact,
    setMapDisplayMode,
    toggleSimulationMode,
    toggleValveClosure,
    closeValve,
    openValve,
    closeZoneValves,
    openZoneValves,
    openAllValves,
    isValveClosed
  };
}
