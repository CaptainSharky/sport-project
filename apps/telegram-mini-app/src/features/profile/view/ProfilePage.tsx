import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { useAccountProfile } from '../../../app/SessionGate';
import { useTraining } from '../../program/model/TrainingContext';
import { programProgress } from '../../program/model/trainingOverview';
import { RequestStatus } from '../../../shared/ui/RequestStatus';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

type ProfileMenuItemProps = {
  title: string;
  icon: 'strength' | 'settings' | 'history';
  to?: string;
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
  to,
}: ProfileMenuItemProps) {
  return (
    <Button
      component={Link}
      to={to ?? '/profile'}
      disabled={!to}
      sx={{
        display: 'flex',
        textAlign: 'left',
        color: 'text.primary',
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
    </Button>
  );
}

export function ProfilePage() {
  const profile = useAccountProfile();
  const overview = useTraining();
  const active = overview.data?.stage === 'active' ? overview.data : undefined;
  const progress = active && programProgress(active.program.workouts);
  const selectedWeek = progress?.next?.weekNumber ?? progress?.weeks.at(-1);
  const avatarUrl = profile.avatarUrl;
  const profileName = profile.displayName;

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
        {/* Аватар пользователя */}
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

        {/* Имя пользователя и ошибки API */}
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

        </Box>
      </Box>

      {/* Заголовок раздела программы */}
      <Typography
        sx={{
          fontSize: 12,
          color: 'text.secondary',
          mb: 1.5,
        }}
      >
        ПРОГРАММА
      </Typography>

      <RequestStatus {...overview} />
      {overview.data && !active && <Typography sx={{ color: 'text.secondary', mb: 2 }}>Активной программы нет.</Typography>}
      {progress && <Box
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
            {progress.weeks.length} недель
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
            {selectedWeek ?? '—'}
          </Typography>
        </Box>
      </Box>}

      {/* Настройки профиля */}
      <ProfileMenuItem
        title="Изменить силовые показатели"
        icon="strength"
        to={active ? '/profile/strength' : undefined}
      />

      <ProfileMenuItem
        title="Округление рабочих весов"
        icon="settings"
        to="/profile/rounding"
      />

      <ProfileMenuItem
        title="История тренировок"
        icon="history"
        to="/profile/history"
      />
    </WorkoutShell>
  );
}
