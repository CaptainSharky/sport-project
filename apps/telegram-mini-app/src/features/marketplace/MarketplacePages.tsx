import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, CircularProgress, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { Link as RouterLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppIcon } from '../../shared/ui/AppIcon';
import { WorkoutShell } from '../../shared/ui/WorkoutShell';
import { getTelegramAdapter } from '../../shared/telegram/telegramAdapter';
import { useOptionalAccountProfile } from '../../app/SessionGate';
import { marketplace, type Course, type CourseDetail, type CoursePage, type Creator, type Order } from './api';

export const categories: Record<string, string> = { strength: 'Сила', cardio: 'Кардио', mobility: 'Мобильность', recovery: 'Восстановление' };
export const levels: Record<string, string> = { beginner: 'Начальный', intermediate: 'Средний', advanced: 'Продвинутый' };
export const errorText = (error: unknown) => error instanceof Error ? error.message : 'Не удалось выполнить запрос.';
export const price = (value: number) => value === 0 ? 'Бесплатно' : `★ ${value}`;

export function MarketShell({ children }: { children: React.ReactNode }) {
  return <WorkoutShell><Stack spacing={2} sx={{ pb: 2 }}><Typography variant="h5" sx={{ fontWeight: 700 }}>Маркетплейс</Typography><Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }} useFlexGap><Button component={RouterLink} to="/marketplace">Каталог</Button><Button component={RouterLink} to="/marketplace/library">Мои покупки</Button><Button component={RouterLink} to="/marketplace/studio">Я автор</Button></Stack>{children}</Stack></WorkoutShell>;
}
const backNavigationState = { canGoBack: true };

function MarketBackButton({ fallback }: { fallback: string }) {
  const { state } = useLocation();
  const navigate = useNavigate();

  function goBack() {
    if (state?.canGoBack === true) {
      navigate(-1);
    } else {
      navigate(fallback, { replace: true });
    }
  }

  return (
    <Button
      onClick={goBack}
      startIcon={<AppIcon name="arrow-left" size={18} />}
      sx={{ alignSelf: 'flex-start' }}
    >
      Назад
    </Button>
  );
}

export function Notice({ error }: { error: string }) { return error ? <Alert severity="error">{error}</Alert> : null; }
export function CourseCard({ course, showDetailsLink = true }: { course: Course; showDetailsLink?: boolean }) {
  return <Card variant="outlined"><Box sx={{ aspectRatio: '16/9', bgcolor: '#354243', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>{course.coverUrl ? <Box component="img" src={course.coverUrl} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Typography variant="h6">SMART STRENGTH</Typography>}</Box><CardContent><Typography variant="h6">{course.title}</Typography><Typography color="text.secondary">{categories[course.category]} · {levels[course.level]}</Typography><Typography sx={{ my: 1, fontWeight: 700 }}>{price(course.priceXtr)}</Typography>{showDetailsLink && <Button component={RouterLink} to={`/marketplace/courses/${course.id}`} state={backNavigationState} variant="outlined">Подробнее</Button>}</CardContent></Card>;
}
export function MarketplacePage({ library = false }: { library?: boolean }) {
  const [query, setQuery] = useState(''); const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState(''); const [level, setLevel] = useState('');
  const [page, setPage] = useState<CoursePage | null>(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  useEffect(() => { const timer = setTimeout(() => { setOffset(0); setDebounced(query); }, 300); return () => clearTimeout(timer); }, [query]);
  useEffect(() => { let active = true; setLoading(true); setError('');
    const params = new URLSearchParams({ limit: '20', offset: String(offset) }); if (debounced) params.set('q', debounced); if (category) params.set('category', category); if (level) params.set('level', level);
    const request = library ? marketplace.library(offset) : marketplace.catalog(params);
    request.then(next => { if (active) setPage(old => offset === 0 || !old ? next : { ...next, items: [...old.items, ...next.items] }); }).catch(e => { if (active) setError(errorText(e)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [library, debounced, category, level, offset]);
  useEffect(() => { setOffset(0); setPage(null); }, [library]);
  return <MarketShell><Typography variant="h6">{library ? 'Мои покупки' : 'Курсы для твоих целей'}</Typography>{!library && <><TextField label="Поиск курсов" value={query} slotProps={{ htmlInput: { maxLength: 120 } }} onChange={e => setQuery(e.target.value)} fullWidth /><Stack direction="row" spacing={1}><TextField select label="Категория" value={category} fullWidth onChange={e => { setOffset(0); setCategory(e.target.value); }}><MenuItem value="">Все</MenuItem>{Object.entries(categories).map(([v, label]) => <MenuItem key={v} value={v}>{label}</MenuItem>)}</TextField><TextField select label="Уровень" value={level} fullWidth onChange={e => { setOffset(0); setLevel(e.target.value); }}><MenuItem value="">Любой</MenuItem>{Object.entries(levels).map(([v, label]) => <MenuItem key={v} value={v}>{label}</MenuItem>)}</TextField></Stack></>}<Notice error={error}/>{loading && <CircularProgress size={26} />}{page?.items.map(c => <CourseCard key={c.id} course={c}/>)}{!loading && !error && page?.items.length === 0 && <><Typography>{library ? 'Пока нет покупок' : 'Курсы не найдены'}</Typography><Button onClick={() => { setQuery(''); setCategory(''); setLevel(''); }} component={library ? RouterLink : 'button'} {...(library ? { to: '/marketplace' } : {})}>В каталог</Button></>}{page?.hasMore && <Button disabled={loading} onClick={() => setOffset(page.offset + page.limit)}>Показать ещё</Button>}</MarketShell>;
}
export function CoursePage() {
  const { id = '' } = useParams(); const profile = useOptionalAccountProfile();
  const [data, setData] = useState<CourseDetail | null>(null); const [author, setAuthor] = useState<Creator | null>(null); const [error, setError] = useState('');
  useEffect(() => { let active = true; setData(null); setError(''); marketplace.detail(id).then(d => { if (active) { setData(d); marketplace.publicCreator(d.course.authorId).then(c => { if (active) setAuthor(c); }).catch(() => {}); } }).catch(e => { if (active) setError(errorText(e)); }); return () => { active = false; }; }, [id]);
  const backButton = <MarketBackButton fallback="/marketplace" />;
  if (!data) return <MarketShell>{backButton}<Notice error={error}/>{!error && <CircularProgress size={26}/>}</MarketShell>;
  const { course, lessons, isPurchased } = data; const isAuthor = course.authorId === profile?.id;
  return <MarketShell>{backButton}<CourseCard course={course} showDetailsLink={false}/><Typography color="text.secondary">Автор: {author?.displayName || 'Автор курса'}</Typography><Typography sx={{ whiteSpace: 'pre-wrap' }}>{course.description}</Typography><Typography variant="h6">Уроки</Typography>{[...lessons].sort((a,b) => a.position-b.position).map(lesson => <Card key={lesson.id} variant="outlined"><CardContent><Typography>{lesson.position}. {lesson.title}</Typography><Typography color="text.secondary">{lesson.isPreview ? 'Бесплатное превью' : lesson.canWatch ? 'Доступен' : 'Доступен после покупки'}{lesson.durationSeconds ? ` · ${Math.ceil(lesson.durationSeconds / 60)} мин` : ''}</Typography>{lesson.canWatch && <Button component={RouterLink} to={`/marketplace/watch/${lesson.id}?course=${course.id}`} state={backNavigationState}>Смотреть</Button>}</CardContent></Card>)}{isAuthor ? <Button component={RouterLink} to={`/marketplace/studio/courses/${id}`}>Мой курс</Button> : !isPurchased && course.priceXtr > 0 ? <Button variant="contained" component={RouterLink} to={`/marketplace/checkout/${id}`}>Купить за {price(course.priceXtr)}</Button> : <Typography>{isPurchased ? 'Курс приобретён' : 'Смотри доступные уроки бесплатно'}</Typography>}</MarketShell>;
}
export function WatchPage() {
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('course');
  const backFallback = courseId && courseId !== '.' && courseId !== '..'
    ? `/marketplace/courses/${encodeURIComponent(courseId)}`
    : '/marketplace';
  const { lessonId = '' } = useParams(); const [url, setUrl] = useState(''); const [error, setError] = useState(''); const [attempt, setAttempt] = useState(0); const video = useRef<HTMLVideoElement>(null); const position = useRef(0);
  useEffect(() => { const meta = document.createElement('meta'); meta.name = 'referrer'; meta.content = 'no-referrer'; document.head.appendChild(meta); return () => { meta.remove(); }; }, []);
  useEffect(() => { let active = true; setError(''); marketplace.playback(lessonId).then(d => { if (active) setUrl(d.url); }).catch(e => { if (active) setError(errorText(e)); }); return () => { active = false; }; }, [lessonId, attempt]);
  return <MarketShell><MarketBackButton fallback={backFallback} /><Typography variant="h6">Просмотр урока</Typography><Notice error={error}/>{url && <video ref={video} key={url} src={url} controls playsInline  style={{ width:'100%', aspectRatio:'16/9', background:'#000' }} onLoadedMetadata={() => { if (video.current) video.current.currentTime = position.current; }} onError={() => { if (attempt === 0) { position.current = video.current?.currentTime || 0; setUrl(''); setAttempt(1); } else setError('Видео недоступно. Попробуй вернуться к курсу.'); }}/ >}{!url && !error && <CircularProgress size={26}/>}</MarketShell>;
}
export function CheckoutPage() {
  const { id = '' } = useParams(); const navigate = useNavigate(); const [course, setCourse] = useState<Course | null>(null); const [order, setOrder] = useState<Order | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const key = useRef(crypto.randomUUID()); const running = useRef(true);
  useEffect(() => { running.current = true; marketplace.detail(id).then(d => { if (running.current) setCourse(d.course); }).catch(e => { if (running.current) setError(errorText(e)); }); return () => { running.current = false; }; }, [id]);
  async function check(orderId: string, poll: boolean) { for (let i=0; i<(poll ? 30 : 1) && running.current; i++) { const next = (await marketplace.order(orderId)).order; if (!running.current) return; setOrder(next); if (next.status === 'paid') { setMessage('Оплата подтверждена. Курс доступен.'); return; } if (next.status === 'refunded') { setMessage('Платёж возвращён, доступ закрыт.'); return; } if (poll) await new Promise(resolve => setTimeout(resolve, 2000)); } if (running.current) setMessage('Ожидаем подтверждение. Проверь статус позже.'); }
  async function buy() { setBusy(true); setError(''); try { const result = await marketplace.checkout(id, key.current); setOrder(result.order); if (result.order.status !== 'pending') { await check(result.order.id, false); return; } if (!result.order.invoiceLink) throw new Error('Счёт пока недоступен. Проверь статус заказа.'); const resultStatus = await getTelegramAdapter().openInvoice(result.order.invoiceLink); if (resultStatus === 'cancelled' || resultStatus === 'failed') { setMessage(resultStatus === 'cancelled' ? 'Оплата отменена.' : 'Оплата не завершена.'); return; } setMessage('Ожидаем подтверждение оплаты.'); await check(result.order.id, true); } catch (e) { setError(errorText(e)); } finally { if (running.current) setBusy(false); } }
  return <MarketShell><Typography variant="h6">Покупка курса</Typography>{course && <Typography>{course.title} · {price(course.priceXtr)}</Typography>}<Typography color="text.secondary">Покупается курс целиком. Доступ откроется после подтверждения оплаты сервером.</Typography><Notice error={error}/>{message && <Alert severity="info">{message}</Alert>}{order?.status === 'paid' ? <Button variant="contained" onClick={() => navigate(`/marketplace/courses/${id}`, { state: backNavigationState })}>Открыть курс</Button> : <><Button disabled={busy || !course} variant="contained" onClick={buy}>Оплатить в Telegram</Button>{order && <Button disabled={busy} onClick={async () => { setBusy(true); try { await check(order.id, false); } catch(e) { setError(errorText(e)); } finally { setBusy(false); } }}>Проверить статус</Button>}</>}</MarketShell>;
}
