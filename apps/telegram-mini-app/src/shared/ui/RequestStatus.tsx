import { Alert, Box, LinearProgress } from '@mui/material';
import { PrimaryButton } from './PrimaryButton';

export function RequestStatus({ loading, error, retry }: {
  loading?: boolean;
  error?: string;
  retry?: () => void;
}) {
  if (loading) return <LinearProgress aria-label="Загрузка" />;
  if (!error) return null;
  return (
    <Box sx={{ display: 'grid', gap: 1.5, my: 1.5 }}>
      <Alert severity="error">{error}</Alert>
      {retry && <PrimaryButton onClick={retry}>Повторить</PrimaryButton>}
    </Box>
  );
}
