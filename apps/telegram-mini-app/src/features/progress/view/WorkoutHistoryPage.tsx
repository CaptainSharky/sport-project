import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { trainingApi } from '../../../shared/api/trainingApi';
import { useApiResource } from '../../../shared/api/useApiResource';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

const pageSize = 20;
const dateFormatter = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' });

export function WorkoutHistoryPage() {
  const [page, setPage] = useState(0);
  const entries = useApiResource(`history:${page}`, signal => trainingApi.history(page, pageSize, signal));
  return (
    <WorkoutShell>
      <Typography component="h1" sx={{ fontSize: 24, fontWeight: 700, mb: 1 }}>История тренировок</Typography>
      <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>Все завершённые тренировки, включая прошлые программы.</Typography>
      <RequestStatus {...entries} />
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {entries.data?.map(entry => (
          <Box key={entry.workoutId} component={Link} to={`/workout/${entry.workoutId}/plan?${new URLSearchParams({ cycleId: entry.cycleId })}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 83, p: 2, bgcolor: 'background.paper', borderRadius: '18px', color: 'text.primary', textDecoration: 'none' }}>
            <AppIcon name="circle-check" size={23} />
            <Box>
              <Typography>Неделя {entry.weekNumber} · День {entry.dayNumber}</Typography>
              <Typography sx={{ color: 'text.secondary' }}>Цикл {entry.cycleNumber}{entry.completedAt ? ` · ${dateFormatter.format(new Date(entry.completedAt))}` : ' · Тренировка завершена'}</Typography>
            </Box>
          </Box>
        ))}
        {entries.data?.length === 0 && <Typography sx={{ color: 'text.secondary' }}>{page ? 'Более старых тренировок нет.' : 'Завершённых тренировок пока нет.'}</Typography>}
      </Box>
      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        {page > 0 && <PrimaryButton disabled={entries.loading} onClick={() => setPage(current => current - 1)}>Новые</PrimaryButton>}
        {entries.data?.length === pageSize && <PrimaryButton onClick={() => setPage(current => current + 1)}>Старые</PrimaryButton>}
      </Box>
    </WorkoutShell>
  );
}
