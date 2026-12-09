import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { AppHeader } from '../shared/ui/AppHeader';
import { RequestStatus } from '../shared/ui/RequestStatus';
import { WelcomePage } from '../features/onboarding/view/WelcomePage';
import { StrengthSetupPage } from '../features/onboarding/view/StrengthSetupPage';
import { HomePage } from '../features/home/view/HomePage';
import { ProfilePage } from '../features/profile/view/ProfilePage';
import { StrengthSettingsPage } from '../features/profile/view/StrengthSettingsPage';
import { RoundingSettingsPage } from '../features/profile/view/RoundingSettingsPage';
import { ProgramPage } from '../features/program/view/ProgramPage';
import { CycleCompletedPage, CycleRecommendationsPage, NewCyclePage } from '../features/program/view/CyclePages';
import { TrainingProvider, useTraining } from '../features/program/model/TrainingContext';
import { trainingEntry } from '../features/program/model/trainingOverview';
import { ProgressPage } from '../features/progress/view/ProgressPage';
import { ExerciseProgressPage } from '../features/progress/view/ExerciseProgressPage';
import { WorkoutHistoryPage } from '../features/progress/view/WorkoutHistoryPage';
import { WorkoutPlanPage } from '../features/workout/view/WorkoutPlanPage';
import { WorkoutActivePage } from '../features/workout/view/WorkoutActivePage';
import { ExerciseSetsPage } from '../features/workout/view/ExerciseSetsPage';
import { RestPage } from '../features/workout/view/RestPage';
import { WorkoutRoute } from '../features/workout/model/WorkoutContext';
import { TestWorkoutPage } from '../features/workout/view/TestWorkoutPage';
import { ExerciseRpePage } from '../features/workout/view/ExerciseRpePage';
import { SessionGate } from './SessionGate';
import { MarketplacePage, CoursePage, WatchPage, CheckoutPage } from '../features/marketplace/MarketplacePages';
import { StudioPage, CourseEditorPage } from '../features/marketplace/StudioPages';

function WelcomeRoute({ resume = false }: { resume?: boolean }) {
  const navigate = useNavigate();
  const overview = useTraining();
  const data = overview.data;
  if (resume && data && data.stage !== 'new') {
    return <Navigate to={trainingEntry(data)} replace />;
  }
  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ width: '100%', maxWidth: 520, mx: 'auto', px: 2, pt: 'max(12px, env(safe-area-inset-top))' }}>
        <AppHeader />
        <RequestStatus {...overview} />
      </Box>
      {data && <WelcomePage onStart={() => navigate(trainingEntry(data), { replace: true })} />}
    </Box>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <SessionGate>
        <TrainingProvider>
          <Routes>
            <Route path="/" element={<WelcomeRoute resume />} />
            <Route path="/welcome" element={<WelcomeRoute />} />
            <Route path="/setup" element={<StrengthSetupPage />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/program" element={<ProgramPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route path="/marketplace/library" element={<MarketplacePage library />} />
            <Route path="/marketplace/courses/:id" element={<CoursePage />} />
            <Route path="/marketplace/watch/:lessonId" element={<WatchPage />} />
            <Route path="/marketplace/checkout/:id" element={<CheckoutPage />} />
            <Route path="/marketplace/studio" element={<StudioPage />} />
            <Route path="/marketplace/studio/courses/:id" element={<CourseEditorPage />} />
            <Route path="/profile/strength" element={<StrengthSettingsPage />} />
            <Route path="/profile/rounding" element={<RoundingSettingsPage />} />
            <Route path="/profile/history" element={<WorkoutHistoryPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/progress/:exerciseId" element={<ExerciseProgressPage />} />
            <Route path="/cycle/:cycleId/complete" element={<CycleCompletedPage />} />
            <Route path="/cycle/:cycleId/strength" element={<CycleRecommendationsPage />} />
            <Route path="/cycle/:cycleId/new" element={<NewCyclePage />} />
            <Route path="/workout/:workoutId" element={<WorkoutRoute />}>
              <Route index element={<Navigate to="plan" replace />} />
              <Route path="plan" element={<WorkoutPlanPage />} />
              <Route path="active" element={<WorkoutActivePage />} />
              <Route path="exercise/:exerciseId/test" element={<TestWorkoutPage />} />
              <Route path="exercise/:exerciseId/rpe" element={<ExerciseRpePage />} />
              <Route path="exercise/:exerciseId" element={<ExerciseSetsPage />} />
              <Route path="rest" element={<RestPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </TrainingProvider>
      </SessionGate>
    </BrowserRouter>
  );
}
