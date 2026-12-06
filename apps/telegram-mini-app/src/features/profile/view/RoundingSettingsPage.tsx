import { useState } from 'react';
import { Box, IconButton, TextField, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { trainingApi } from '../../../shared/api/trainingApi';
import type { Exercise, RoundingSetting } from '../../../shared/api/trainingTypes';
import { useAction } from '../../../shared/api/useAction';
import { useApiResource } from '../../../shared/api/useApiResource';
import { confirmedWrite } from '../../../shared/api/writeConfirmation';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { useTraining } from '../../program/model/TrainingContext';
import { usesBodyWeight } from '../../workout/model/workoutFlow';

export function RoundingSettingsPage() {
  const settings = useApiResource('rounding', async signal => {
    const [exercises, rounding] = await Promise.all([trainingApi.exercises(signal), trainingApi.roundingSettings(signal)]);
    return { exercises, rounding };
  });
  return (
    <WorkoutShell>
      <Typography component="h1" sx={{ fontSize: 20, fontWeight: 700, mb: 1 }}>Округление рабочих весов</Typography>
      <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>Укажи индивидуальный шаг округления для каждого упражнения с весом.</Typography>
      <RequestStatus {...settings} />
      {settings.data && <RoundingForm exercises={settings.data.exercises} initial={settings.data.rounding} />}
    </WorkoutShell>
  );
}

function RoundingForm({ exercises, initial }: { exercises: Exercise[]; initial: RoundingSetting[] }) {
  const navigate = useNavigate();
  const overview = useTraining();
  const action = useAction();
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState<Record<number, string>>(() => Object.fromEntries(initial.map(item => [item.exerciseId, String(item.roundingStep)])));
  const supported = exercises.filter(exercise => !usesBodyWeight(exercise.name) && values[exercise.id] !== undefined);
  const numberOf = (id: number) => Number(values[id].replace(',', '.'));
  const dirty = supported.map(exercise => ({ exerciseId: exercise.id, roundingStep: numberOf(exercise.id) })).filter(item =>
    !saved.some(setting => setting.exerciseId === item.exerciseId && setting.roundingStep === item.roundingStep),
  );

  function update(id: number, value: string) {
    setValues(previous => ({ ...previous, [id]: value }));
  }

  function adjust(id: number, delta: number) {
    const value = numberOf(id);
    const next = Math.min(9999.99, Math.max(0.01, (Number.isFinite(value) ? value : 0) + delta));
    update(id, String(Number(next.toFixed(2))));
  }

  function save() {
    const invalid = dirty.some(({ roundingStep }) => !Number.isFinite(roundingStep) || roundingStep < 0.01 || roundingStep > 9999.99 || Number(roundingStep.toFixed(2)) !== roundingStep);
    if (invalid) { action.setError('Шаг должен быть от 0,01 до 9999,99 кг с точностью до 0,01.'); return; }
    void action.run(async () => {
      try {
        for (const { exerciseId, roundingStep } of dirty) {
          const current = await confirmedWrite(
            () => trainingApi.roundingSettings(),
            () => trainingApi.updateRounding(exerciseId, roundingStep),
            values => values.some(item => item.exerciseId === exerciseId && item.roundingStep === roundingStep),
          );
          setSaved(current);
        }
      } catch (error) {
        const current = await trainingApi.roundingSettings().catch(() => undefined);
        if (current) setSaved(current);
        throw error;
      } finally {
        if (dirty.length) overview.retry();
      }
      navigate('/profile');
    });
  }

  return (
    <Box component="form" noValidate onSubmit={event => { event.preventDefault(); save(); }} sx={{ display: 'grid', gap: 1.25 }}>
      {supported.map(exercise => (
        <Box key={exercise.id} sx={{ bgcolor: 'background.paper', borderRadius: '17px', p: 1.75 }}>
          <Typography sx={{ mb: 1.25 }}>{exercise.name}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Typography sx={{ color: 'text.secondary' }}>Шаг, кг</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <IconButton aria-label={`Уменьшить шаг — ${exercise.name}`} disabled={action.busy || numberOf(exercise.id) <= 0.01} onClick={() => adjust(exercise.id, -0.5)} sx={{ borderRadius: 2, bgcolor: '#354B49' }}><AppIcon name="minus" size={18} /></IconButton>
              <TextField size="small" value={values[exercise.id]} disabled={action.busy} onChange={event => update(exercise.id, event.target.value)} slotProps={{ htmlInput: { inputMode: 'decimal', 'aria-label': `Шаг — ${exercise.name}` } }} sx={{ width: 90, '& input': { textAlign: 'center', color: 'primary.main' } }} />
              <IconButton aria-label={`Увеличить шаг — ${exercise.name}`} disabled={action.busy || numberOf(exercise.id) >= 9999.99} onClick={() => adjust(exercise.id, 0.5)} sx={{ borderRadius: 2, bgcolor: '#354B49' }}><AppIcon name="plus" size={18} /></IconButton>
            </Box>
          </Box>
        </Box>
      ))}
      {supported.length === 0 && <Typography sx={{ color: 'text.secondary' }}>Настроек округления пока нет.</Typography>}
      <RequestStatus error={action.error} />
      <PrimaryButton type="submit" disabled={action.busy || !dirty.length}>{action.busy ? 'Сохраняем…' : 'Сохранить настройки'}</PrimaryButton>
    </Box>
  );
}
