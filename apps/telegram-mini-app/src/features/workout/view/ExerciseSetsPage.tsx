import { useState } from 'react';
import { Box, IconButton, TextField, Typography } from '@mui/material';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import type { SetResult, WorkoutSet } from '../../../shared/api/trainingTypes';
import { useAction } from '../../../shared/api/useAction';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { useWorkout } from '../model/WorkoutContext';
import { availableSet, exerciseStage, orderedSets, parseActualSet, plannedSet, setHasPlan, TEST_BLOCK, usesBodyWeight, WORK_BLOCK } from '../model/workoutFlow';

export function ExerciseSetsPage({ block = WORK_BLOCK }: { block?: number }) {
  const navigate = useNavigate();
  const { exerciseId } = useParams();
  const { workout, saveSet } = useWorkout();
  const exercise = workout.exercises.find(item => item.id === exerciseId);
  const workoutPath = `/workout/${workout.id}`;
  if (!exercise) return <Navigate to={`${workoutPath}/active`} replace />;
  if (workout.status !== 'IN_PROGRESS') return <Navigate to={`${workoutPath}/plan`} replace />;

  const base = `${workoutPath}/exercise/${exercise.id}`;
  const isTest = block === TEST_BLOCK;
  const hasTests = exercise.sets.some(set => set.blockNumber === TEST_BLOCK);
  const sets = orderedSets(exercise).filter(set => set.blockNumber === block);
  const stage = exerciseStage(exercise);
  const locked = !isTest && (stage === 'test' || stage === 'rpe');
  const bodyWeight = usesBodyWeight(exercise.exerciseName);
  const next = availableSet(exercise);
  const completed = sets.filter(set => set.status === 'COMPLETED').length;
  const done = exercise.status === 'COMPLETED';

  return (
    <WorkoutShell>
      <Box component="button" type="button" onClick={() => navigate(`${workoutPath}/active`)} sx={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 0.75, bgcolor: 'transparent', border: 0, p: 0, mb: 1.5, color: 'text.secondary', cursor: 'pointer' }}>
        <AppIcon name="arrow-left" size={16} />
        <Typography sx={{ fontSize: 11 }}>НЕДЕЛЯ {workout.weekNumber} · ДЕНЬ {workout.dayNumber}</Typography>
      </Box>
      <Typography component="h1" sx={{ fontSize: 20, fontWeight: 700, mb: 1.5 }}>{exercise.exerciseName}</Typography>
      {(isTest || hasTests) && (
        <Box sx={{ bgcolor: '#23392E', borderRadius: '12px', p: 1.5, mb: 2 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <AppIcon name={locked ? 'lock' : 'check'} size={17} />
            <Typography sx={{ color: 'primary.main', fontSize: 13, fontWeight: 600 }}>
              {isTest ? 'Тестовый блок' : locked ? 'Рабочие подходы заблокированы' : `RPE сохранён · ${exercise.checkpointRpe ?? '—'}`}
            </Typography>
          </Box>
          <Typography sx={{ color: 'text.secondary', fontSize: 12, mt: 0.75 }}>
            {locked ? 'Сначала выполни тестовые подходы и введи RPE.' : 'Выполняй подходы по порядку и сохраняй фактические результаты.'}
          </Typography>
        </Box>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{isTest ? 'ТЕСТОВЫЕ ПОДХОДЫ' : 'РАБОЧИЕ ПОДХОДЫ'}</Typography>
        <Typography variant="caption" sx={{ color: 'primary.main' }}>{completed} / {sets.length}</Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: 0.5, mb: 1.5 }}>
        {sets.map(set => <Box key={set.id} sx={{ height: 5, flex: 1, borderRadius: 5, bgcolor: set.status === 'COMPLETED' ? 'primary.main' : '#405052' }} />)}
      </Box>
      <Box sx={{ display: 'grid', gap: 1, mb: 1.5 }}>
        {sets.map(set => {
          const saved = set.status === 'COMPLETED';
          const current = next?.id === set.id;
          return (
            <Box key={set.id} sx={{ bgcolor: current ? '#273E30' : 'background.paper', borderRadius: '14px', overflow: 'hidden' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5 }}>
                <AppIcon name={saved ? 'circle-check' : current ? 'chevron-right' : 'lock'} size={18} />
                <Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Подход {set.setNumber}</Typography>
                  <Typography sx={{ fontSize: 12, color: current ? 'primary.main' : 'text.secondary' }}>
                    {saved ? `${set.actualWeight === null ? 'Свой вес' : `${set.actualWeight} кг`} × ${set.actualReps ?? '—'}` : plannedSet(set, bodyWeight)}
                  </Typography>
                  {!saved && !current && <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {set.status === 'SKIPPED' ? 'Пропущен' : locked ? 'Ожидает тестового блока и RPE' : !setHasPlan(set, bodyWeight) ? 'Расчёт пока недоступен' : 'Ожидает предыдущего подхода'}
                  </Typography>}
                </Box>
              </Box>
              {current && <SetForm set={set} bodyWeight={bodyWeight} onSave={async result => {
                await saveSet(exercise.id, set.id, result);
                navigate(`${workoutPath}/rest`);
              }} />}
            </Box>
          );
        })}
        {sets.length === 0 && <Typography sx={{ color: 'text.secondary' }}>В этом блоке нет подходов.</Typography>}
      </Box>
      {isTest && stage !== 'test' && !done && <PrimaryButton onClick={() => navigate(stage === 'rpe' ? `${base}/rpe` : base)}>
        {stage === 'rpe' ? 'Оценить RPE' : 'К рабочим подходам'}
      </PrimaryButton>}
      {isTest && stage === 'test' && <PrimaryButton variant="outlined" onClick={() => navigate(base)}>Посмотреть рабочие подходы</PrimaryButton>}
      {locked && <PrimaryButton onClick={() => navigate(`${base}/${stage}`)}>{stage === 'rpe' ? 'Оценить RPE' : 'К тестовым подходам'}</PrimaryButton>}
      {done && <PrimaryButton onClick={() => navigate(`${workoutPath}/active`)}>Завершить упражнение</PrimaryButton>}
    </WorkoutShell>
  );
}

function SetForm({ set, bodyWeight, onSave }: { set: WorkoutSet; bodyWeight: boolean; onSave: (result: SetResult) => Promise<void> }) {
  const [weight, setWeight] = useState(String(set.plannedWeight ?? ''));
  const [reps, setReps] = useState(String(set.plannedReps ?? ''));
  const action = useAction();
  return (
    <Box component="form" noValidate onSubmit={event => {
      event.preventDefault();
      const result = parseActualSet(weight, reps, bodyWeight);
      if (!result) { action.setError('Проверь вес и количество повторений.'); return; }
      void action.run(() => onSave(result));
    }} sx={{ p: 1.5, borderTop: '1px solid #405746' }}>
      <Typography sx={{ color: 'text.secondary', textAlign: 'center', fontSize: 12 }}>Рекомендованный результат</Typography>
      <Typography sx={{ textAlign: 'center', fontSize: 23, fontWeight: 700, mb: 1.5 }}>{plannedSet(set, bodyWeight)}</Typography>
      <Typography sx={{ fontSize: 15, fontWeight: 600, mb: 1 }}>Фактический результат</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1, mb: 1.5 }}>
        <ResultField label="Вес, кг" value={weight} setValue={setWeight} step={2.5} min={0} disabled={action.busy} />
        <ResultField label="Повторения" value={reps} setValue={setReps} step={1} min={1} disabled={action.busy} />
      </Box>
      <RequestStatus error={action.error} />
      <PrimaryButton type="submit" disabled={action.busy} endIcon={<AppIcon name="check" size={17} dark />}>
        {action.busy ? 'Сохраняем…' : 'Сохранить подход'}
      </PrimaryButton>
    </Box>
  );
}

function ResultField({ label, value, setValue, step, min, disabled }: {
  label: string; value: string; setValue: (value: string) => void; step: number; min: number; disabled: boolean;
}) {
  const number = Number(value.replace(',', '.'));
  function adjust(change: number) {
    setValue(String(Math.max(min, Number(((Number.isFinite(number) ? number : min) + change).toFixed(2)))));
  }
  return (
    <Box sx={{ bgcolor: '#1B302B', borderRadius: '12px', p: 1, minWidth: 0 }}>
      <TextField fullWidth size="small" label={label} value={value} onChange={event => setValue(event.target.value)} disabled={disabled} slotProps={{ htmlInput: { inputMode: step === 1 ? 'numeric' : 'decimal' } }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
        <IconButton aria-label={`Уменьшить — ${label}`} disabled={disabled || number <= min} onClick={() => adjust(-step)}><AppIcon name="minus" size={17} /></IconButton>
        <IconButton aria-label={`Увеличить — ${label}`} disabled={disabled} onClick={() => adjust(step)}><AppIcon name="plus" size={17} /></IconButton>
      </Box>
    </Box>
  );
}
