import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react';

type WorkoutState = {
  selectedWeek: number;
  setSelectedWeek: (week: number) => void;
};

const WorkoutContext = createContext<WorkoutState | null>(
  null,
);

export function WorkoutProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [selectedWeek, setSelectedWeek] = useState(1);

  return (
    <WorkoutContext.Provider
      value={{
        selectedWeek,
        setSelectedWeek,
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
}

export function useWorkout() {
  const context = useContext(WorkoutContext);

  if (!context) {
    throw new Error(
      'useWorkout must be inside WorkoutProvider',
    );
  }

  return context;
}