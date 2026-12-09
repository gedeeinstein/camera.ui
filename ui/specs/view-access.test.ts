import { assignableViews, isViewLimited, userViewAccessSchema, visibleViews } from '@shared/types';
import { describe, expect, it } from 'vitest';

const user = (role: string, views: string[], viewAccess?: { viewIds: string[]; defaultViewId?: string }) => ({
  role,
  viewAccess,
  preferences: { camview: { views: views.map((_id) => ({ _id })) } },
});

const users = [user('master', ['lobby', 'warehouse']), user('admin', ['office']), user('user', ['own'])];

describe('Camview view access', () => {
  it('leaves a user without a limit on their own views', () => {
    expect(visibleViews(user('user', ['own']), users)).toEqual([{ _id: 'own' }]);
  });

  it('shows a limited user only the assigned admin views', () => {
    const limited = user('user', ['own'], { viewIds: ['warehouse', 'office', 'own', 'deleted'] });
    expect(visibleViews(limited, users)).toEqual([{ _id: 'warehouse' }, { _id: 'office' }]);
  });

  it('shows nothing when no view is assigned', () => {
    expect(visibleViews(user('user', ['own'], { viewIds: [] }), users)).toEqual([]);
  });

  it('never limits an admin', () => {
    const admin = user('admin', ['office'], { viewIds: [] });
    expect(isViewLimited(admin)).toBe(false);
    expect(visibleViews(admin, users)).toEqual([{ _id: 'office' }]);
  });

  it('offers only admin views for assignment', () => {
    expect(assignableViews(users)).toEqual([{ _id: 'lobby' }, { _id: 'warehouse' }, { _id: 'office' }]);
  });

  it('accepts a limit or null', () => {
    expect(userViewAccessSchema.safeParse({ viewAccess: { viewIds: ['a'], defaultViewId: 'a' } }).success).toBe(true);
    expect(userViewAccessSchema.safeParse({ viewAccess: null }).success).toBe(true);
    expect(userViewAccessSchema.safeParse({}).success).toBe(false);
  });
});
