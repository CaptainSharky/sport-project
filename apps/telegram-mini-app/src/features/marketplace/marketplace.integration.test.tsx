// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { MarketplacePage } from './MarketplacePages';

vi.mock('./api', () => ({ marketplace: { catalog: vi.fn().mockResolvedValue({ items: [{ id:'course-1', title:'Силовая база', description:'Тренировка', category:'strength', level:'beginner', priceXtr:100, coverUrl:null }], limit:20, offset:0, hasMore:false }) } }));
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
