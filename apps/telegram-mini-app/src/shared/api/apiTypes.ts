
// Краткая информация о пользователе
// из ответа авторизации.
export interface UserSummary {
  id: string;
  telegramId: number;
  displayName: string;
  username?: string | null;
  avatarUrl?: string | null;
}

// Пара токенов авторизации.
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

// Запрос авторизации через Telegram.
export interface TelegramAuthRequest {
  initData: string;
}

// Ответ после авторизации.
export interface AuthResponse extends TokenPair {
  isNewUser: boolean;
  user: UserSummary;
}

// Запрос обновления токенов.
export interface RefreshRequest {
  refreshToken: string;
}

// Профиль текущего пользователя.
export interface MyProfile {
  id: string;
  telegramId: number;
  displayName: string;
  avatarUrl?: string | null;
  trainingProfileCompleted: boolean;
  createdAt: string;
}

// Запрос изменения имени пользователя.
export interface UpdateProfileRequest {
  displayName: string;
}

// Допустимые значения пола.
export type Sex = 'male' | 'female' | 'other';

// Уровень подготовки.
export type ExperienceLevel =
  | 'beginner'
  | 'intermediate'
  | 'advanced';

// Цель тренировок.
export type TrainingGoal =
  | 'build_muscle'
  | 'gain_strength'
  | 'lose_weight'
  | 'general_fitness';

// Данные для сохранения тренировочного профиля.
export interface TrainingProfileInput {
  age: number | null;
  sex: Sex | null;
  heightCm: number | null;
  weightKg: number | null;
  experienceLevel: ExperienceLevel | null;
  goal: TrainingGoal | null;
  workoutsPerWeek: number | null;
}

// Тренировочный профиль из API.
export interface TrainingProfile
  extends TrainingProfileInput {
  userId: string;
  updatedAt: string;
}

// Ответ проверки состояния сервера.
export interface HealthResponse {
  status: string;
  service: 'accounts-service';
}
