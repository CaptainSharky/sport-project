import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { Navigate, useNavigate } from 'react-router-dom';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import type { WorkoutStatus, WorkoutSummary } from '../../../shared/api/trainingTypes';
import { useTraining } from '../model/TrainingContext';
import { programProgress } from '../model/trainingOverview';

const statusText: Record<WorkoutStatus, string> = {
  PLANNED: 'Запланирована',
  IN_PROGRESS: 'В процессе',
  COMPLETED: 'Завершена',
  SKIPPED: 'Пропущена',
};

export function ProgramPage() {
  const overview = useTraining();
  if (!overview.data) return <WorkoutShell><RequestStatus {...overview} /></WorkoutShell>;
  if (overview.data.stage !== 'active') return <Navigate to="/home" replace />;
  return <ProgramSchedule key={overview.data.cycle.id} workouts={overview.data.program.workouts} />;
}

function ProgramSchedule({ workouts }: { workouts: WorkoutSummary[] }) {
  const navigate = useNavigate();
  const { weeks, next } = programProgress(workouts);
  const [selectedWeek, setSelectedWeek] = useState(next?.weekNumber ?? weeks[0]);
  const selectedWorkouts = workouts.filter(workout => workout.weekNumber === selectedWeek).sort((a, b) => a.dayNumber - b.dayNumber);
  return (
    <WorkoutShell>
      <Typography component="h1" sx={{ fontSize: 25, fontWeight: 700, mb: 1 }}>Моя программа</Typography>
      <Typography sx={{ fontSize: 15, color: 'text.secondary', lineHeight: 1.45, mb: 2 }}>
        Выбери неделю и тренировку. Пустой кружок станет зелёной галочкой после выполнения.
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.25, mb: 2 }}>
        {weeks.map(week => (
          <Box key={week} component="button" type="button" aria-pressed={week === selectedWeek} onClick={() => setSelectedWeek(week)} sx={{ minHeight: 63, bgcolor: week === selectedWeek ? 'primary.main' : 'background.paper', color: week === selectedWeek ? 'primary.contrastText' : 'text.primary', border: 0, borderRadius: '16px', cursor: 'pointer', display: 'grid', placeContent: 'center', gap: '3px', textAlign: 'center' }}>
            <Typography sx={{ fontSize: 11, opacity: 0.8 }}>НЕДЕЛЯ</Typography>
            <Typography sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1 }}>{week}</Typography>
          </Box>
        ))}
      </Box>
      {selectedWeek && <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 1.25 }}>ТРЕНИРОВКИ НЕДЕЛИ {selectedWeek}</Typography>}
      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {selectedWorkouts.map(workout => (
          <Box key={workout.workoutId} component="button" type="button" onClick={() => navigate(`/workout/${workout.workoutId}/plan`)} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: 'background.paper', borderRadius: '17px', border: 0, color: 'text.primary', textAlign: 'left', p: 1.5, minHeight: 70, cursor: 'pointer' }}>
            {workout.status === 'COMPLETED' ? <AppIcon name="circle-check" size={30} /> : <Box sx={{ width: 30, height: 30, border: '2px solid #77898A', borderRadius: '50%', flexShrink: 0 }} />}
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontSize: 15 }}>Тренировка {workout.dayNumber}</Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{workout.exerciseCount} упр. · {statusText[workout.status]}</Typography>
            </Box>
            <AppIcon name="chevron-right" size={23} />
          </Box>
        ))}
        {!selectedWorkouts.length && <Typography sx={{ color: 'text.secondary' }}>Тренировок пока нет.</Typography>}
      </Box>
    </WorkoutShell>
  );
}
