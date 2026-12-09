import { Box, Button, Typography } from '@mui/material';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { trainingApi } from '../../../shared/api/trainingApi';
import type { ExerciseProgress } from '../../../shared/api/trainingTypes';
import { useApiResource } from '../../../shared/api/useApiResource';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { usesBodyWeight } from '../../workout/model/workoutFlow';

export function ExerciseProgressPage() {
  const { exerciseId } = useParams();
  const [query] = useSearchParams();
  const location = useLocation();
  const cycleId = query.get('cycleId') ?? undefined;
  const id = Number(exerciseId);
  const progress = useApiResource(`${id}:${cycleId}`, signal => {
    if (!Number.isSafeInteger(id) || id < 1) return Promise.reject(new Error('Упражнение не найдено.'));
    return trainingApi.progress(id, cycleId, signal);
  });
  const back = location.state?.back;
  return (
    <WorkoutShell>
      <Button component={Link} to={typeof back === 'string' && back.startsWith('/workout/') ? back : '/progress'} startIcon={<AppIcon name="arrow-left" size={17} />} sx={{ alignSelf: 'flex-start', color: 'text.secondary', px: 0, fontSize: 12 }}>ПРОГРЕСС УПРАЖНЕНИЯ</Button>
      <RequestStatus {...progress} />
      {progress.data && <ProgressResults data={progress.data} />}
    </WorkoutShell>
  );
}

const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

function ProgressResults({ data }: { data: ExerciseProgress }) {
  const bodyWeight = usesBodyWeight(data.exerciseName);
  const series = data.weeklyProgress.flatMap(result => {
    const value = bodyWeight ? result.repetitions : result.weight;
    return value === null ? [] : [{ week: result.weekNumber, value }];
  });
  const unit = bodyWeight ? ' повт.' : ' кг';
  const first = bodyWeight ? series[0]?.value ?? null : data.firstWeight;
  const last = bodyWeight ? series.at(-1)?.value ?? null : data.lastWeight;
  const change = bodyWeight && first !== null && last !== null ? last - first : data.weightIncrease;
  return (
    <>
      <Typography component="h1" sx={{ fontSize: 18, fontWeight: 700, mb: 1 }}>{data.exerciseName}</Typography>
      <Box sx={{ bgcolor: 'background.paper', borderRadius: '15px', p: 1.5, mb: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>{bodyWeight ? 'ДИНАМИКА ПОВТОРЕНИЙ' : 'ДИНАМИКА РАБОЧЕГО ВЕСА'}</Typography>
          <AppIcon name="trending-up" size={16} />
        </Box>
        {series.length > 0 ? (
          <>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, my: 1 }}>
              <Typography sx={{ fontSize: 28, fontWeight: 600 }}>{last === null ? '—' : `${format.format(last)}${unit}`}</Typography>
              {change !== null && <Typography sx={{ color: 'primary.main' }}>{change > 0 ? '+' : ''}{format.format(change)}{unit}</Typography>}
            </Box>
            <WeekChart series={series} unit={unit} />
            {bodyWeight && <Typography variant="caption" sx={{ color: 'text.secondary' }}>Повторения в подходах, выбранных сервером за неделю.</Typography>}
          </>
        ) : <Typography sx={{ color: 'text.secondary', my: 2 }}>Результатов для графика пока нет.</Typography>}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 1 }}>
        {[{ label: 'Первый результат', value: first }, { label: 'Последний результат', value: last }].map(({ label, value }, index) => (
          <Box key={label} sx={{ bgcolor: '#273E30', borderRadius: '16px', p: 1.5 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>{label}</Typography>
            <Typography sx={{ fontSize: 24, fontWeight: 600, color: index === 0 ? 'text.primary' : 'primary.main' }}>{value === null ? '—' : `${format.format(value)}${unit}`}</Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5 }}>ИСТОРИЯ ПОДХОДОВ</Typography>
      <Box sx={{ display: 'grid', gap: 1 }}>
        {data.history.map(result => (
          <Box key={`${result.workoutId}:${result.setNumber}`} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 1, bgcolor: 'background.paper', borderRadius: '18px', p: 1.5 }}>
            <Typography sx={{ fontWeight: 600 }}>Неделя {result.weekNumber}</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>День {result.dayNumber}{result.rpe === null ? '' : ` · RPE ${format.format(result.rpe)}`}</Typography>
            <Typography sx={{ color: 'primary.main', ml: 'auto', fontSize: 17, fontWeight: 600 }}>{result.weight === null ? 'Свой вес' : `${format.format(result.weight)} кг`} × {result.repetitions ?? '—'}</Typography>
          </Box>
        ))}
        {data.history.length === 0 && <Typography sx={{ color: 'text.secondary' }}>Сохранённых рабочих подходов пока нет.</Typography>}
      </Box>
    </>
  );
}

function WeekChart({ series, unit }: { series: { week: number; value: number }[]; unit: string }) {
  const firstWeek = series[0].week;
  const lastWeek = series[series.length - 1].week;
  const min = Math.min(...series.map(point => point.value));
  const max = Math.max(...series.map(point => point.value));
  const points = series.map(({ week, value }) => ({
    week, value,
    x: firstWeek === lastWeek ? 160 : 10 + (week - firstWeek) / (lastWeek - firstWeek) * 300,
    y: min === max ? 72 : 136 - (value - min) / (max - min) * 118,
  }));
  const line = points.map(point => `${point.x},${point.y}`).join(' ');
  const area = `${points[0].x},146 ${line} ${points.at(-1)?.x},146`;
  const middleWeek = Math.floor((firstWeek + lastWeek) / 2);
  return (
    <>
      <Box component="svg" viewBox="0 0 320 155" sx={{ display: 'block', width: '100%', mb: 1 }} role="img" aria-label={series.map(point => `Неделя ${point.week}, ${format.format(point.value)}${unit}`).join('. ')}>
        {[26, 64, 102, 140].map(y => <line key={y} x1={6} x2={314} y1={y} y2={y} stroke="#405052" strokeDasharray="4 5" />)}
        <polygon points={area} fill="#2E4935" />
        <polyline points={line} fill="none" stroke="#C8F866" strokeWidth={3} />
        {points.map(point => <circle key={point.week} cx={point.x} cy={point.y} r={3.5} fill="#C8F866"><title>{`Неделя ${point.week}: ${format.format(point.value)}${unit}`}</title></circle>)}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: firstWeek === lastWeek ? 'center' : 'space-between' }}>
        {[...new Set([firstWeek, middleWeek, lastWeek])].map(week => <Typography key={week} variant="caption" sx={{ color: 'text.secondary' }}>Неделя {week}</Typography>)}
      </Box>
    </>
  );
}
