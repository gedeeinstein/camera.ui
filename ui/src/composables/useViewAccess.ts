import { isViewLimited } from '@shared/types';

import { UsersQuery } from '@/api/routes/users.js';

import type { Ref } from 'vue';

// the default view opens once per app load, later switches stay
const openedFor = new Set<string>();

export function useViewAccess(viewIds: Ref<string[]>, open: (viewId: string) => void) {
  const { user } = storeToRefs(useAuthStore());
  const { data: me } = new UsersQuery().getUserQuery(computed(() => user.value?.username ?? ''));

  // a user without admin rights waits for the record before the edit buttons appear
  const viewsEditable = computed(() => user.value?.role !== 'user' || (me.value !== undefined && !isViewLimited(me.value)));

  watch(
    [me, viewIds],
    () => {
      const id = user.value?._id;
      const defaultViewId = me.value && isViewLimited(me.value) ? me.value.viewAccess?.defaultViewId : undefined;
      if (!id || openedFor.has(id) || !defaultViewId || !viewIds.value.includes(defaultViewId)) return;

      openedFor.add(id);
      open(defaultViewId);
    },
    { immediate: true },
  );

  return { viewsEditable };
}
