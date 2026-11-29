import {
  Box,
  Button,
  Dialog,
  DialogContent,
  Skeleton,
  Typography,
} from '@mui/material';

type DialogStatus =
  | 'confirm'
  | 'loading'
  | 'error'
  | null;

type WorkoutStatusDialogProps = {
  status: DialogStatus;
  onClose: () => void;
  onConfirm?: () => void;
  onRetry?: () => void;
};

export function WorkoutStatusDialog({
  status,
  onClose,
  onConfirm,
  onRetry,
}: WorkoutStatusDialogProps) {
  const isLoading = status === 'loading';

  return (
    <Dialog
      open={status !== null}
      onClose={(_, reason) => {
        if (isLoading) return;

        if (
          reason === 'escapeKeyDown' ||
          reason === 'backdropClick'
        ) {
          onClose();
        }
      }}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            bgcolor: '#101617',
            color: '#F5F6F7',
            borderRadius: '20px',
            m: 2,
            width: 'calc(100% - 32px)',
            maxWidth: 390,
            boxShadow: '0 16px 48px rgba(0,0,0,0.35)',
          },
        },
      }}
    >
      <DialogContent
        sx={{
          p: 2.5,
          '&:last-child': {
            pb: 2.5,
          },
        }}
      >
        {/* Подтверждение завершения */}
        {status === 'confirm' && (
          <Box>
            <Typography
              sx={{
                fontSize: 20,
                fontWeight: 700,
                mb: 1.5,
              }}
            >
              Завершить тренировку?
            </Typography>

            <Typography
              sx={{
                fontSize: 14,
                color: '#AAB7B9',
                lineHeight: 1.5,
                mb: 2,
              }}
            >
              Тренировка будет сохранена
              и отмечена выполненной.
            </Typography>

            <Button
              fullWidth
              variant="contained"
              onClick={onConfirm}
              sx={{
                bgcolor: '#C8F866',
                color: '#101617',
                borderRadius: '12px',
                minHeight: 46,
                textTransform: 'none',
                fontWeight: 700,
                '&:hover': {
                  bgcolor: '#B9EA58',
                },
              }}
            >
              Завершить тренировку ✓
            </Button>

            <Button
              fullWidth
              variant="text"
              onClick={onClose}
              sx={{
                mt: 1,
                color: '#C8F866',
                textTransform: 'none',
                fontWeight: 600,
                justifyContent: 'flex-start',
              }}
            >
              Продолжить тренировку
            </Button>
          </Box>
        )}

        {/* Состояние загрузки */}
        {status === 'loading' && (
          <Box
            role="status"
            aria-label="Сохранение данных"
            aria-busy="true"
          >
            <Typography
              sx={{
                fontSize: 27,
                color: '#C8F866',
                mb: 1.5,
                lineHeight: 1,
              }}
            >
              ◷
            </Typography>

            {[60, 100, 100, 75].map(
              (width, index) => (
                <Skeleton
                  key={index}
                  variant="rounded"
                  animation="wave"
                  width={`${width}%`}
                  height={index === 0 ? 23 : 21}
                  sx={{
                    mb: 1.5,
                    bgcolor: '#334747',
                    borderRadius: '7px',
                    '&::after': {
                      bgcolor:
                        'rgba(255,255,255,0.06)',
                    },
                  }}
                />
              )
            )}
          </Box>
        )}

        {/* Ошибка сохранения */}
        {status === 'error' && (
          <Box role="alert">
            <Typography
              sx={{
                fontSize: 26,
                color: '#C8F866',
                mb: 1,
                lineHeight: 1,
              }}
            >
              ⚠
            </Typography>

            <Typography
              sx={{
                fontSize: 20,
                fontWeight: 700,
                mb: 1.5,
              }}
            >
              Не удалось сохранить подход
            </Typography>

            <Typography
              sx={{
                fontSize: 14,
                lineHeight: 1.5,
                color: '#AAB7B9',
                mb: 2,
              }}
            >
              Проверь соединение и попробуй
              ещё раз.
            </Typography>

            <Button
              fullWidth
              variant="contained"
              onClick={onRetry}
              sx={{
                bgcolor: '#C8F866',
                color: '#101617',
                borderRadius: '12px',
                minHeight: 46,
                textTransform: 'none',
                fontWeight: 700,
                '&:hover': {
                  bgcolor: '#B9EA58',
                },
              }}
            >
              Повторить →
            </Button>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}
