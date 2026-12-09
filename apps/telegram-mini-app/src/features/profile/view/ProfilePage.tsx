import { Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { useProfileProgram } from '../model/useProfileProgram';
import { useProfile } from '../model/useProfile';

type ProfileMenuItemProps = {
  title: string;
  icon: 'strength' | 'settings' | 'history';
  onClick?: () => void;
};

function ProfileMenuIcon({
  icon,
}: {
  icon: ProfileMenuItemProps['icon'];
}) {
  if (icon === 'history') {
    return <AppIcon name="history" size={23} />;
  }

  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      sx={{
        width: 23,
        height: 23,
        flexShrink: 0,
        color: 'primary.main',
      }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon === 'strength' ? (
        <>
          <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
          <path d="M12 3v6h6" />
          <path d="m12 3 6 6" />
          <path d="m10 17 1-4 7-7 3 3-7 7-4 1Z" />
        </>
      ) : (
        <>
          <path d="M3 5h4m4 0h10" />
          <path d="M3 12h10m4 0h4" />
          <path d="M3 19h4m4 0h10" />
          <path d="M7 2v6" />
          <path d="M17 9v6" />
          <path d="M7 16v6" />
        </>
      )}
    </Box>
  );
}

function ProfileMenuItem({
  title,
  icon,
  onClick,
}: ProfileMenuItemProps) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      disabled={!onClick}
      sx={{
        border: 0,
        color: 'text.primary',
        font: 'inherit',
        textAlign: 'left',
        cursor: onClick ? 'pointer' : 'default',

        '&:disabled': {
          opacity: 1,
        },

        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
        },

        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: 52,
        width: '100%',
        bgcolor: 'background.paper',
        borderRadius: '16px',
        px: 2,
        py: 1.5,
        mb: 1.5,
        boxSizing: 'border-box',
      }}
    >
      <ProfileMenuIcon icon={icon} />

      <Typography
        sx={{
          flex: 1,
          fontSize: 14,
          fontWeight: 600,
        }}
      >
        {title}
      </Typography>

      <AppIcon
        name="chevron-right"
        size={18}
      />
    </Box>
  );
}

export function ProfilePage() {
  const navigate = useNavigate();

  const {
    program,
    isLoading: isProgramLoading,
    error: programError,
    retry: retryProgram,
  } = useProfileProgram();

  const {
    profile,
    isLoading,
    error,
    isDemoMode,
  } = useProfile();

  const profileName = isLoading
    ? 'Загрузка...'
    : error
      ? 'Профиль недоступен'
      : isDemoMode
        ? 'Спортсмен'
        : profile?.displayName ?? 'Пользователь';

  const avatarUrl = profile?.avatarUrl;


  return (
    <WorkoutShell>
      {/* Заголовок */}
      <Typography
        component="h1"
        sx={{
          fontSize: 24,
          fontWeight: 700,
          lineHeight: 1.3,
          mb: 1.5,
        }}
      >
        Профиль и настройки
      </Typography>

      {/* Карточка пользователя */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          bgcolor: 'background.paper',
          borderRadius: '20px',
          p: 2,
          mb: 1.5,
        }}
      >
        {/* Аватар */}
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            bgcolor: '#344E32',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          {avatarUrl ? (
            <Box
              component="img"
              src={avatarUrl}
              alt="Аватар пользователя"
              sx={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <AppIcon name="user" size={28} />
          )}
        </Box>

        {/* Имя пользователя */}
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 600,
              overflowWrap: 'anywhere',
            }}
          >
            {profileName}
          </Typography>

          {error && (
            <Typography
              sx={{
                fontSize: 12,
                color: 'error.main',
                mt: 0.5,
              }}
            >
              {error}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Раздел программы */}
      <Typography
        sx={{
          fontSize: 12,
          color: 'text.secondary',
          mb: 1.5,
        }}
      >
        ПРОГРАММА
      </Typography>

      {/* Информация о программе */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          borderRadius: '20px',
          px: 2,
          mb: 1.5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography
            sx={{
              fontSize: 14,
              color: 'text.secondary',
            }}
          >
            Программа
          </Typography>

          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {isProgramLoading
            ? 'Загрузка...'
            : program
              ? `${program.totalWeeks} недель`
              : '—'}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 2,
          }}
        >
          <Typography
            sx={{
              fontSize: 14,
              color: 'text.secondary',
            }}
          >
            Текущая неделя
          </Typography>

          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 600,
              color: 'primary.main',
            }}
          >
            {isProgramLoading
            ? 'Загрузка...'
            : program
              ? program.currentWeek
              : '—'}
          </Typography>
        </Box>
      </Box>

      {programError ? (
  <Box sx={{ mb: 2 }}>
    <Typography
      sx={{
        fontSize: 13,
        color: 'error.main',
        mb: 1,
      }}
    >
      {programError}
    </Typography>

    <Box
      component="button"
      type="button"
      onClick={retryProgram}
      sx={{
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        border: 0,
        borderRadius: '12px',
        px: 2,
        py: 1,
        cursor: 'pointer',
      }}
    >
      Повторить
    </Box>
  </Box>
) : !isProgramLoading && !program ? (
  <Typography
    sx={{
      fontSize: 13,
      color: 'text.secondary',
      mb: 2,
    }}
  >
    Нет активной программы тренировок.
  </Typography>
) : null}

      {/* Настройки профиля */}
      <ProfileMenuItem
        title="Изменить силовые показатели"
        icon="strength"
        onClick={() => navigate('/profile/strength')}
      />

      <ProfileMenuItem
        title="Округление рабочих весов"
        icon="settings"
        onClick={() => navigate('/profile/rounding')}
      />

      <ProfileMenuItem
        title="История тренировок"
        icon="history"
        onClick={() => navigate('/profile/history')}
      />
    </WorkoutShell>
  );
}