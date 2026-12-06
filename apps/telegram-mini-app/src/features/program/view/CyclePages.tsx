import { Box, Divider, Typography } from '@mui/material';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { trainingApi } from '../../../shared/api/trainingApi';
import { useApiResource } from '../../../shared/api/useApiResource';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { createCycle, StrengthForm } from '../../onboarding/view/StrengthSetupPage';
import { useTraining } from '../model/TrainingContext';
import { programProgress } from '../model/trainingOverview';

export function CycleCompletedPage() {
  const { cycleId = '' } = useParams();
  const navigate = useNavigate();
  const completion = useApiResource(cycleId, async signal => {
    await trainingApi.results(cycleId, signal);
    return trainingApi.program(cycleId, signal);
  });
  const progress = completion.data && programProgress(completion.data.workouts);
  return (
    <WorkoutShell>
      <RequestStatus {...completion} />
      {progress && <>
        <CycleHeading icon="trophy" title="Программа завершена!" subtitle="Пора обновить показатели и подготовиться к следующим тренировкам." />
        <Box sx={{ bgcolor: 'background.paper', borderRadius: '16px', p: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography sx={{ color: 'text.secondary' }}>Прогресс программы</Typography>
            <Typography sx={{ color: 'primary.main', fontWeight: 700 }}>{progress.percent}%</Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.5, mb: 1 }}>
            {progress.weeks.map(week => <Box key={week} sx={{ height: 5, flex: 1, borderRadius: 4, bgcolor: progress.completedWeeks.includes(week) ? 'primary.main' : 'divider' }} />)}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main' }}><AppIcon name="circle-check" size={14} />
            <Typography variant="body2">{progress.completedWeeks.length} из {progress.weeks.length} недель выполнено</Typography>
          </Box>
        </Box>
        <Box sx={{ mt: 'auto', pt: 3 }}><PrimaryButton onClick={() => navigate(`/cycle/${cycleId}/strength`)} endIcon={<AppIcon name="check" size={17} dark />}>Обновить силовые показатели</PrimaryButton></Box>
      </>}
    </WorkoutShell>
  );
}

export function CycleRecommendationsPage() {
  const { cycleId = '' } = useParams();
  const overview = useTraining();
  if (!overview.data) return <WorkoutShell><RequestStatus {...overview} /></WorkoutShell>;
  if (overview.data.stage !== 'completed' || overview.data.results.cycleId !== cycleId) {
    return <Navigate to="/home" replace />;
  }
  return <RecommendationsForm key={cycleId} cycleId={cycleId} />;
}

function RecommendationsForm({ cycleId }: { cycleId: string }) {
  const navigate = useNavigate();
  const overview = useTraining();
  const form = useApiResource(cycleId, async signal => {
    const [exercises, results] = await Promise.all([trainingApi.exercises(signal), trainingApi.results(cycleId, signal)]);
    return { exercises, results };
  });
  if (!form.data) return <WorkoutShell><RequestStatus {...form} /></WorkoutShell>;

  return <StrengthForm exercises={form.data.exercises} recommendations={form.data.results.exercises} backTo={`/cycle/${cycleId}/complete`} onSave={async values => {
    const created = await createCycle(values);
    overview.retry();
    navigate(`/cycle/${created.id}/new`, { replace: true });
  }} />;
}

export function NewCyclePage() {
  const { cycleId = '' } = useParams();
  const navigate = useNavigate();
  const overview = useTraining();
  const creation = useApiResource(cycleId, async signal => {
    const cycle = await trainingApi.activeCycle(signal);
    if (cycle?.id !== cycleId) return null;
    return programProgress((await trainingApi.program(cycleId, signal)).workouts);
  });
  if (creation.data === null) return <Navigate to="/home" replace />;
  return (
    <WorkoutShell>
      <RequestStatus {...creation} />
      {creation.data && <>
        <CycleHeading icon="refresh-cw" title="Новый тренировочный цикл" subtitle={`Силовые показатели обновлены. Программа готова к следующим ${creation.data.weeks.length} неделям тренировок.`} />
        <Box sx={{ bgcolor: 'background.paper', borderRadius: '20px', p: 2, display: 'grid', gap: 1.25, mb: 1.5 }}>
          <Typography sx={{ color: 'text.secondary' }}>Программа <Box component="strong" sx={{ color: 'text.primary', ml: 1 }}>{creation.data.weeks.length} недель</Box></Typography>
          <Divider />
          <Typography sx={{ color: 'text.secondary' }}>Текущая неделя <Box component="strong" sx={{ color: 'text.primary', ml: 1 }}>{creation.data.next?.weekNumber ?? '—'} из {creation.data.weeks.length}</Box></Typography>
          <Divider />
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Typography sx={{ color: 'text.secondary' }}>Силовые показатели</Typography><Typography sx={{ color: 'primary.main' }}>✓ Обновлены</Typography>
          </Box>
        </Box>
        <Box sx={{ bgcolor: '#273E30', borderRadius: '20px', p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}><AppIcon name="leaf" size={22} /><Typography sx={{ fontWeight: 600 }}>Рекомендация по восстановлению</Typography></Box>
          <Typography sx={{ color: 'text.secondary' }}>Перед новой программой рекомендуется уделить примерно неделю восстановлению.</Typography>
        </Box>
        <Box sx={{ mt: 'auto', pt: 3 }}><PrimaryButton onClick={() => { overview.retry(); navigate('/home', { replace: true }); }} endIcon={<AppIcon name="check" size={17} dark />}>На главную страницу</PrimaryButton></Box>
      </>}
    </WorkoutShell>
  );
}

function CycleHeading({ icon, title, subtitle }: { icon: 'trophy' | 'refresh-cw'; title: string; subtitle: string }) {
  return (
    <Box sx={{ textAlign: 'center', mb: 1.5 }}>
      <Box sx={{ width: 88, height: 88, bgcolor: '#314D36', borderRadius: '50%', display: 'grid', placeItems: 'center', mx: 'auto', mb: 1.5 }}><AppIcon name={icon} size={38} /></Box>
      {icon === 'trophy' && <Typography variant="caption" sx={{ color: 'primary.main' }}>ПОЗДРАВЛЯЕМ!</Typography>}
      <Typography component="h1" sx={{ mt: 0.5, mb: 1, fontSize: 24, lineHeight: 1.25, fontWeight: 700 }}>{title}</Typography>
      <Typography sx={{ color: 'text.secondary' }}>{subtitle}</Typography>
    </Box>
  );
}
