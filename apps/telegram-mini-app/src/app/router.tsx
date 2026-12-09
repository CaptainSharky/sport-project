import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';

import { Box } from '@mui/material';

import { AppHeader } from '../shared/ui/AppHeader';

import { WelcomePage } from '../features/onboarding/view/WelcomePage';
import { StrengthSetupPage } from '../features/onboarding/view/StrengthSetupPage';
import { HomePage } from '../features/home/view/HomePage';

import { ProfilePage } from '../features/profile/view/ProfilePage';
import { WorkoutHistoryPage } from '../features/profile/view/WorkoutHistoryPage';
import { StrengthSettingsPage } from '../features/profile/view/StrengthSettingsPage';
import { RoundingSettingsPage } from '../features/profile/view/RoundingSettingsPage';

import { ProgressPage } from '../features/progress/view/ProgressPage';
import { ExerciseProgressPage } from '../features/progress/view/ExerciseProgressPage';

import { ProgramPage } from '../features/program/view/ProgramPage';
import { ProgramCompletedPage } from '../features/program/view/ProgramCompletedPage';
import { CycleStrengthUpdatePage } from '../features/program/view/CycleStrengthUpdatePage';
import { NewCyclePage } from '../features/program/view/NewCyclePage';

import { WorkoutPlanPage } from '../features/workout/view/WorkoutPlanPage';
import { WorkoutActivePage } from '../features/workout/view/WorkoutActivePage';
import { ExerciseSetsPage } from '../features/workout/view/ExerciseSetsPage';
import { RestPage } from '../features/workout/view/RestPage';

import { WorkoutProvider } from '../features/workout/model/WorkoutContext';
import { TestWorkoutPage } from '../features/workout/view/TestWorkoutPage';
import { ExerciseRpePage } from '../features/workout/view/ExerciseRpePage';

// import { ActionsPage } from '../features/actions/view/ActionsPage';
// import { ArticlePage } from '../features/actions/view/ArticlePage';

import { SessionGate } from './SessionGate';

import {
  MarketplacePage,
  CoursePage,
  WatchPage,
  CheckoutPage,
} from '../features/marketplace/MarketplacePages';

import {
  StudioPage,
  CourseEditorPage,
} from '../features/marketplace/StudioPages';

function WelcomeRoute() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        bgcolor: 'background.default',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 520,
          mx: 'auto',
          px: 2,
          pt: 'max(12px, env(safe-area-inset-top))',
        }}
      >
        <AppHeader />
      </Box>

      <WelcomePage
        onStart={() => navigate('/home')}
      />
    </Box>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
    <SessionGate>
      <WorkoutProvider>
        <Routes>
          <Route
            path="/"
            element={<Navigate to="/welcome" replace />}
          />

          <Route
            path="/welcome"
            element={<WelcomeRoute />}
          />

          <Route
            path="/setup"
            element={<StrengthSetupPage />}
          />

          <Route
            path="/home"
            element={<HomePage />}
          />

          <Route
            path="/profile"
            element={<ProfilePage />}
          />

          <Route
            path="/profile/history"
            element={<WorkoutHistoryPage />}
          />

          <Route
            path="/profile/strength"
            element={<StrengthSettingsPage />}
          />

          <Route
            path="/profile/rounding"
            element={<RoundingSettingsPage />}
          />

          <Route
            path="/program"
            element={<ProgramPage />}
          />

          <Route
            path="/program/completed"
            element={<ProgramCompletedPage />}
          />

          <Route
            path="/program/update-strength"
            element={<CycleStrengthUpdatePage />}
          />

          <Route
            path="/program/new-cycle"
            element={<NewCyclePage />}
          />

          <Route
            path="/progress"
            element={<ProgressPage />}
          />

          <Route
            path="/progress/:exerciseId"
            element={<ExerciseProgressPage />}
          />

          {/* <Route
            path="/actions"
            element={<ActionsPage />}
          />

          <Route
            path="/actions/:articleId"
            element={<ArticlePage />}
          /> */}

          <Route
  path="/marketplace"
  element={<MarketplacePage />}
/>

<Route
  path="/marketplace/library"
  element={<MarketplacePage library />}
/>

<Route
  path="/marketplace/courses/:id"
  element={<CoursePage />}
/>

<Route
  path="/marketplace/watch/:lessonId"
  element={<WatchPage />}
/>

<Route
  path="/marketplace/checkout/:id"
  element={<CheckoutPage />}
/>

<Route
  path="/marketplace/studio"
  element={<StudioPage />}
/>

<Route
  path="/marketplace/studio/courses/:id"
  element={<CourseEditorPage />}
/>

<Route
  path="/actions/*"
  element={<Navigate to="/marketplace" replace />}
/>

          <Route
            path="/workout/:day/exercise/:id/test"
            element={<TestWorkoutPage />}
          />

          <Route
            path="/workout/:day/exercise/:id/rpe"
            element={<ExerciseRpePage />}
          />

          <Route
            path="/workout/:day/plan"
            element={<WorkoutPlanPage />}
          />

          <Route
            path="/workout/:day/active"
            element={<WorkoutActivePage />}
          />

          <Route
            path="/workout/:day/exercise/:id"
            element={<ExerciseSetsPage />}
          />

          <Route
            path="/workout/:day/rest"
            element={<RestPage />}
          />

          <Route
            path="*"
            element={<Navigate to="/welcome" replace />}
          />
        </Routes>
      </WorkoutProvider>
      </SessionGate>
    </BrowserRouter>
  );
}