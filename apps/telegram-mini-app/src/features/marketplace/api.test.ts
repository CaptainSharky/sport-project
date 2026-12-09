import { afterEach, expect, it, vi } from 'vitest';
import { authorize, clearSession } from '../../shared/api/authSession';
import { marketplace } from './api';

vi.mock('../../shared/api/apiConfig', () => ({ API_URL: 'https://accounts.test/api/v1', ACCOUNTS_V2_URL: 'https://accounts.test/api/v2', MARKETPLACE_URL: 'https://market.test/api/v1/marketplace' }));
afterEach(() => { clearSession(); vi.unstubAllGlobals(); });

it('loads the public catalogue without an access token and preserves filters', async () => {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json({items:[],limit:20,offset:0,hasMore:false}));
  vi.stubGlobal('fetch', fetchMock);
  await marketplace.catalog(new URLSearchParams({ q:'сила', category:'strength', limit:'20', offset:'0' }));
  const [url, options] = fetchMock.mock.calls[0];
  expect(new URL(String(url)).searchParams.get('q')).toBe('сила');
  expect(new URL(String(url)).searchParams.get('category')).toBe('strength');
  expect(new Headers(options?.headers).has('Authorization')).toBe(false);
});

it('refreshes one shared session for parallel marketplace requests and retries with the new token', async () => {
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (url, options) => {
    if (String(url).endsWith('/auth/telegram')) return Response.json({ accessToken:'old',refreshToken:'refresh-old',expiresIn:3600,user:{id:'1'} });
    if (String(url).endsWith('/auth/refresh')) return Response.json({ accessToken:'new',refreshToken:'refresh-new',expiresIn:3600 });
    if (new Headers(options?.headers).get('Authorization') === 'Bearer old') return Response.json({error:{message:'expired'}},{status:401});
    return Response.json({items:[],limit:20,offset:0,hasMore:false});
  });
  vi.stubGlobal('fetch', fetchMock);
  await authorize('signed');
  await Promise.all([marketplace.library(),marketplace.creatorCourses()]);
  expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/auth/refresh'))).toHaveLength(1);
  const retries = fetchMock.mock.calls.filter(([url, opts]) => String(url).startsWith('https://market.test') && new Headers(opts?.headers).get('Authorization') === 'Bearer new');
  expect(retries).toHaveLength(2);
});

it('uses the checkout idempotency key and does not infer a paid status', async () => {
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async url => String(url).endsWith('/auth/telegram') ? Response.json({accessToken:'token',refreshToken:'refresh',expiresIn:3600,user:{id:'1'}}) : Response.json({order:{id:'order',status:'pending'},currency:'XTR'}));
  vi.stubGlobal('fetch',fetchMock);
  await authorize('signed');
  const result = await marketplace.checkout('course','same-key');
  expect(result.order.status).toBe('pending');
  const [url, opts] = fetchMock.mock.calls[1];
  expect(String(url)).toContain('/courses/course/checkout');
  expect(new Headers(opts?.headers).get('Idempotency-Key')).toBe('same-key');
});

it('sends creator profile to Accounts V2 and lesson data to marketplace', async () => {
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async url => String(url).endsWith('/auth/telegram') ? Response.json({accessToken:'token',refreshToken:'refresh',expiresIn:3600,user:{id:'1'}}) : Response.json({}));
  vi.stubGlobal('fetch',fetchMock);
  await authorize('signed');
  await marketplace.saveCreator({headline:'Тренер',bio:'Описание'});
  await marketplace.addLesson('course',{title:'Урок',position:1,isPreview:true});
  expect(fetchMock.mock.calls[1][0]).toBe('https://accounts.test/api/v2/users/me/creator-profile');
  expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).toEqual({title:'Урок',position:1,isPreview:true});
});

it('preserves server access denial for a locked lesson', async () => {
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async url => String(url).endsWith('/auth/telegram') ? Response.json({accessToken:'token',refreshToken:'refresh',expiresIn:3600,user:{id:'1'}}) : Response.json({error:{code:'FORBIDDEN',message:'Нет доступа'}},{status:403}));
  vi.stubGlobal('fetch',fetchMock);
  await authorize('signed');
  await expect(marketplace.playback('lesson')).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
});
