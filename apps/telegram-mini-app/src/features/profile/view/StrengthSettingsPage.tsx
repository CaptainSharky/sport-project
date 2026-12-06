import { useNavigate } from 'react-router-dom';
import { Typography } from '@mui/material';
import { trainingApi } from '../../../shared/api/trainingApi';
import { useApiResource } from '../../../shared/api/useApiResource';
import { confirmedWrite } from '../../../shared/api/writeConfirmation';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { StrengthForm } from '../../onboarding/view/StrengthSetupPage';
import { useTraining } from '../../program/model/TrainingContext';

export function StrengthSettingsPage() {
  const overview = useTraining();
  if (!overview.data) return <WorkoutShell><RequestStatus {...overview} /></WorkoutShell>;
  if (overview.data.stage !== 'active') return <WorkoutShell><Typography>Активной программы нет.</Typography></WorkoutShell>;
  return <ActiveStrengthSettings key={overview.data.cycle.id} cycleId={overview.data.cycle.id} />;
}

function ActiveStrengthSettings({ cycleId }: { cycleId: string }) {
  const navigate = useNavigate();
  const overview = useTraining();
  const settings = useApiResource(cycleId, async signal => {
    const [exercises, starts] = await Promise.all([trainingApi.exercises(signal), trainingApi.strengthStarts(cycleId, signal)]);
    return { exercises, starts };
  });
  if (!settings.data) return <WorkoutShell><RequestStatus {...settings} /></WorkoutShell>;
  const { exercises, starts } = settings.data;
  return <StrengthForm exercises={exercises} starts={starts} onSave={async values => {
    const dirty = values.filter(input => !starts.some(start => start.exerciseId === input.exerciseId && start.weight === input.weight && start.repetitions === input.repetitions));
    if (dirty.length) {
      await confirmedWrite(
        () => trainingApi.strengthStarts(cycleId),
        () => trainingApi.updateStrengthStarts(cycleId, dirty),
        current => dirty.every(input => current.some(start => start.exerciseId === input.exerciseId && start.weight === input.weight && start.repetitions === input.repetitions)),
      );
      overview.retry();
    }
    navigate('/profile');
  }} />;
}
