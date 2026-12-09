import { ACCOUNTS_V2_URL, MARKETPLACE_URL } from '../../shared/api/apiConfig';
import { ApiError, requestJson } from '../../shared/api/apiClient';
import { hasSession, withAuthorizedSession } from '../../shared/api/authSession';

export type Category = 'strength' | 'cardio' | 'mobility' | 'recovery';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type CourseInput = { title: string; description: string; category: Category; level: Level; priceXtr: number; coverUrl: string | null };
export type Course = CourseInput & { id: string; authorId: string; status: 'draft' | 'published' | 'archived' };
export type LessonInput = { title: string; position: number; isPreview: boolean };
export type Lesson = LessonInput & { id: string; courseId: string; canWatch: boolean; videoReady: boolean; durationSeconds: number | null };
export type CoursePage = { items: Course[]; offset: number; limit: number; hasMore: boolean };
export type CourseDetail = { course: Course; lessons: Lesson[]; isPurchased: boolean };
export type Order = { id: string; status: 'pending' | 'paid' | 'refunded'; invoiceLink: string | null; title: string; amountXtr: number };
export type Sales = { items: Order[]; paidSales: number; grossXtr: number; sellerAccruedXtr: number; hasMore: boolean };
export type Creator = { userId: string; displayName: string; avatarUrl: string | null; creatorProfile: { headline: string; bio: string } | null };

function send<T>(base: string, path: string, options: RequestInit = {}, authorized = true): Promise<T> {
  const url = `${base}${path}`;
  if (!authorized) return requestJson<T>(url, options);
  return withAuthorizedSession((token, signal) => {
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return requestJson<T>(url, { ...options, headers, signal });
  }, options.signal);
}
const json = (method: string, body?: unknown): RequestInit => ({ method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const market = <T>(path: string, options?: RequestInit, authorized = true) => send<T>(MARKETPLACE_URL, path, options, authorized);
const accounts = <T>(path: string, options?: RequestInit, authorized = true) => send<T>(ACCOUNTS_V2_URL, path, options, authorized);
const id = (value: string) => encodeURIComponent(value);

export const marketplace = {
  catalog: (query: URLSearchParams) => market<CoursePage>(`/courses?${query}`, {}, false),
  detail: (courseId: string) => market<CourseDetail>(`/courses/${id(courseId)}`, {}, hasSession()),
  library: (offset = 0) => market<CoursePage>(`/me/library?limit=20&offset=${offset}`),
  creatorCourses: (offset = 0) => market<CoursePage>(`/creator/courses?limit=20&offset=${offset}`),
  sales: (offset = 0) => market<Sales>(`/creator/sales?limit=20&offset=${offset}`),
  creator: () => accounts<Creator>('/users/me/creator-profile'),
  publicCreator: (userId: string) => accounts<Creator>(`/users/${id(userId)}/creator`, {}, false),
  saveCreator: (data: { headline: string; bio: string }) => accounts<Creator>('/users/me/creator-profile', json('PUT', data)),
  createCourse: (data: CourseInput) => market<Course>('/creator/courses', json('POST', data)),
  updateCourse: (courseId: string, data: CourseInput) => market<Course>(`/creator/courses/${id(courseId)}`, json('PUT', data)),
  addLesson: (courseId: string, data: LessonInput) => market<Lesson>(`/creator/courses/${id(courseId)}/lessons`, json('POST', data)),
  updateLesson: (lessonId: string, data: LessonInput) => market<Lesson>(`/creator/lessons/${id(lessonId)}`, json('PUT', data)),
  deleteLesson: (lessonId: string) => market<void>(`/creator/lessons/${id(lessonId)}`, json('DELETE')),
  publish: (courseId: string) => market<Course>(`/creator/courses/${id(courseId)}/publish`, json('POST')),
  archive: (courseId: string) => market<Course>(`/creator/courses/${id(courseId)}/archive`, json('POST')),
  playback: (lessonId: string) => market<{ url: string; expiresIn: number; contentType: string }>(`/lessons/${id(lessonId)}/playback`, json('POST'), hasSession()),
  checkout: (courseId: string, key: string) => market<{ order: Order; currency: 'XTR' }>(`/courses/${id(courseId)}/checkout`, { method: 'POST', headers: { 'Idempotency-Key': key } }),
  order: (orderId: string) => market<{ order: Order; currency: 'XTR' }>(`/orders/${id(orderId)}`),
};

export function uploadVideo(lessonId: string, file: File, progress: (value: number) => void): Promise<void> {
  return withAuthorizedSession((token, signal) => new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    signal.addEventListener('abort', abort, { once: true });
    xhr.open('PUT', `${MARKETPLACE_URL}/creator/lessons/${id(lessonId)}/video`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', 'video/mp4');
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100)); };
    xhr.onload = () => {
      signal.removeEventListener('abort', abort);
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = `Ошибка загрузки: ${xhr.status}`;
      try { message = JSON.parse(xhr.responseText)?.error?.message || message; } catch { /* use status */ }
      reject(new ApiError(xhr.status, message));
    };
    xhr.onerror = () => reject(new ApiError(0, 'Не удалось загрузить видео. Обновите урок перед повторной попыткой.'));
    xhr.onabort = () => reject(new DOMException('Загрузка отменена', 'AbortError'));
    if (signal.aborted) return reject(new DOMException('Загрузка отменена', 'AbortError'));
    xhr.send(file);
  }));
}
