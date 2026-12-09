import { createContext, useContext, type ReactNode } from 'react';
import { useApiResource } from '../../../shared/api/useApiResource';
import { loadTrainingOverview } from './trainingOverview';

const TrainingContext = createContext<ReturnType<typeof useTrainingResource> | null>(null);

function useTrainingResource() {
  return useApiResource('training-overview', loadTrainingOverview);
}

export function TrainingProvider({ children }: { children: ReactNode }) {
  const overview = useTrainingResource();
  return <TrainingContext.Provider value={overview}>{children}</TrainingContext.Provider>;
}

export function useTraining() {
  const overview = useContext(TrainingContext);
  if (!overview) throw new Error('Тренировочная программа недоступна.');
  return overview;
}
