import React, { createContext, useContext, useMemo } from 'react';
import { RedFacilitoRepositoryImpl } from '../../../infrastructure/repositories/RedFacilitoRepositoryImpl';
import { GetFacilitoGroupedReportByDateUseCase } from '../../../application/usecases/red-facilito/GetFacilitoGroupedReportByDateUseCase';
import { GetFacilitoDailyCollectionDetailByDateUseCase } from '../../../application/usecases/red-facilito/GetFacilitoDailyCollectionDetailByDateUseCase';

interface RedFacilitoContextType {
  getGroupedReportByDate: GetFacilitoGroupedReportByDateUseCase;
  getDailyCollectionDetailByDate: GetFacilitoDailyCollectionDetailByDateUseCase;
}

const RedFacilitoContext = createContext<RedFacilitoContextType | null>(null);

export const RedFacilitoProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const value = useMemo<RedFacilitoContextType>(() => {
    const repository = new RedFacilitoRepositoryImpl();
    return {
      getGroupedReportByDate: new GetFacilitoGroupedReportByDateUseCase(
        repository
      ),
      getDailyCollectionDetailByDate:
        new GetFacilitoDailyCollectionDetailByDateUseCase(repository)
    };
  }, []);

  return (
    <RedFacilitoContext.Provider value={value}>
      {children}
    </RedFacilitoContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useRedFacilitoContext = (): RedFacilitoContextType => {
  const context = useContext(RedFacilitoContext);
  if (!context) {
    throw new Error(
      'useRedFacilitoContext must be used within a RedFacilitoProvider'
    );
  }
  return context;
};
