
import { authorizedRequest } from './authSession';

import type {
  MyProfile,
  UpdateProfileRequest,
  TrainingProfile,
  TrainingProfileInput,
} from './apiTypes';

// Получение профиля текущего пользователя.
export function getMyProfile(): Promise<MyProfile> {
  return authorizedRequest<MyProfile>(
    '/users/me',
    {
      method: 'GET',
    },
  );
}

// Изменение имени пользователя.
export function updateMyProfile(
  data: UpdateProfileRequest,
): Promise<MyProfile> {
  return authorizedRequest<MyProfile>(
    '/users/me',
    {
      method: 'PATCH',
      body: JSON.stringify({
        displayName: data.displayName.trim(),
      }),
    },
  );
}

// Получение тренировочного профиля.
export function getTrainingProfile(): Promise<TrainingProfile> {
  return authorizedRequest<TrainingProfile>(
    '/users/me/training-profile',
    {
      method: 'GET',
    },
  );
}

// Сохранение тренировочного профиля.
export function updateTrainingProfile(
  data: TrainingProfileInput,
): Promise<TrainingProfile> {
  return authorizedRequest<TrainingProfile>(
    '/users/me/training-profile',
    {
      method: 'PUT',
      body: JSON.stringify({
        age: data.age,
        sex: data.sex,
        heightCm: data.heightCm,
        weightKg: data.weightKg,
        experienceLevel: data.experienceLevel,
        goal: data.goal,
        workoutsPerWeek: data.workoutsPerWeek,
      }),
    },
  );
}
