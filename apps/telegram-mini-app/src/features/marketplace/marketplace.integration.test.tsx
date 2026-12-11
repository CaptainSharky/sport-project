// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { CoursePage, MarketplacePage, WatchPage } from './MarketplacePages';

vi.mock('./api', () => {
  const course = {
    id: 'course-1',
    authorId: 'author-1',
    title: 'Силовая база',
    description: 'Тренировка',
    category: 'strength',
    level: 'beginner',
    priceXtr: 100,
    coverUrl: null,
  };
  const page = { items: [course], limit: 20, offset: 0, hasMore: false };

  return {
    marketplace: {
      catalog: vi.fn().mockResolvedValue(page),
      library: vi.fn().mockResolvedValue(page),
      detail: vi.fn().mockResolvedValue({
        course,
        lessons: [{ id: 'lesson-1', title: 'Разминка', position: 1, canWatch: true }],
        isPurchased: true,
      }),
      publicCreator: vi.fn().mockResolvedValue({ displayName: 'Тренер' }),
      playback: vi.fn().mockRejectedValue(new Error('Видео недоступно')),
    },
  };
});
vi.mock('../../app/SessionGate', () => ({ useOptionalAccountProfile: () => ({ id:'user-1' }) }));

afterEach(() => { vi.unstubAllGlobals(); });

it('renders a course returned by the catalogue with its price and details link', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div'); document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => { root.render(<MemoryRouter><MarketplacePage /></MemoryRouter>); });
  expect(container.textContent).toContain('Силовая база');
  expect(container.textContent).toContain('★ 100');
  expect(container.querySelector('a[href="/marketplace/courses/course-1"]')).not.toBeNull();
  await act(async () => root.unmount()); container.remove();
});

it('goes back from a lesson with a playback error to its course and then to purchases', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  async function click(selector: string, label: string) {
    const control = [...container.querySelectorAll<HTMLElement>(selector)]
      .find(element => element.textContent?.trim() === label);
    expect(control).toBeDefined();
    await act(async () => { control?.click(); });
  }

  try {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/marketplace/library']}>
          <Routes>
            <Route path="/marketplace/library" element={<MarketplacePage library />} />
            <Route path="/marketplace/courses/:id" element={<CoursePage />} />
            <Route path="/marketplace/watch/:lessonId" element={<WatchPage />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    await click('a', 'Подробнее');
    await click('a', 'Смотреть');
    expect(container.textContent).toContain('Видео недоступно');
    await click('button', 'Назад');
    expect(container.textContent).toContain('Разминка');
    await click('button', 'Назад');
    expect(container.querySelector('h6')?.textContent).toBe('Мои покупки');
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});
