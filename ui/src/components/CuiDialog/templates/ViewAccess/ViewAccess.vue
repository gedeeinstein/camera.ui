<template>
  <div class="flex flex-col gap-6">
    <div class="flex items-center justify-between gap-4">
      <div class="flex flex-col">
        <label for="limit-views" class="cui-label">{{ $t('views.settings.view_access.limit') }}</label>
        <span class="text-xs text-muted">{{ $t('views.settings.view_access.limit_info') }}</span>
      </div>
      <ToggleSwitch v-model="limited" input-id="limit-views" />
    </div>

    <template v-if="limited">
      <div class="flex flex-col field-gap">
        <label class="cui-label">{{ $t('views.settings.view_access.allowed') }}</label>
        <span v-if="!views.length" class="text-sm text-muted">{{ $t('views.settings.view_access.no_views') }}</span>
        <div class="flex flex-col gap-3 max-h-[300px] overflow-y-auto">
          <label v-for="view in views" :key="view._id" class="flex items-center gap-3 cursor-pointer">
            <Checkbox v-model="viewIds" :value="view._id" />
            <span class="text-sm">{{ view.name }}</span>
            <span class="text-xs text-muted">{{ view.owner }}</span>
          </label>
        </div>
      </div>

      <div class="flex flex-col field-gap">
        <label class="cui-label">{{ $t('views.settings.view_access.default') }}</label>
        <Select v-model="defaultViewId" :options="allowedViews" option-label="name" option-value="_id" :disabled="!allowedViews.length" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { UsersQuery } from '@/api/routes/users.js';

import type { DBViewAccess } from '@shared/types';
import type { ViewAccessProps } from './types.js';

const props = defineProps<ViewAccessProps>();

const usersQuery = new UsersQuery();
const { data: users } = usersQuery.getUsersQuery({ page: 1, pageSize: -1 });

const limited = ref(props.user.viewAccess !== undefined);
const viewIds = ref<string[]>([...(props.user.viewAccess?.viewIds ?? [])]);
const defaultViewId = ref(props.user.viewAccess?.defaultViewId);

const views = computed(() =>
  (users.value?.result ?? [])
    .filter((user) => user.role !== 'user')
    .flatMap((user) => user.preferences.camview.views.map((view) => ({ _id: view._id, name: view.name, owner: user.username }))),
);
const allowedViews = computed(() => views.value.filter((view) => viewIds.value.includes(view._id)));

watch(allowedViews, (allowed) => {
  if (users.value && !allowed.some((view) => view._id === defaultViewId.value)) defaultViewId.value = allowed[0]?._id;
});

async function onConfirm(): Promise<{ viewAccess: DBViewAccess | null } | null> {
  // without the view list a save would drop every assigned view
  if (!users.value) return null;
  if (!limited.value) return { viewAccess: null };
  return { viewAccess: { viewIds: allowedViews.value.map((view) => view._id), defaultViewId: defaultViewId.value } };
}

defineExpose({
  onConfirm,
});
</script>
