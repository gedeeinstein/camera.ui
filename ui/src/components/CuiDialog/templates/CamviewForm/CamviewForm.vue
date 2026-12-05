<template>
  <Form ref="formRef" class="flex flex-col gap-6" :validation-schema="schema" :initial-values="viewForm">
    <Field v-slot="{ field, errors }" v-model.trim="viewForm.name" name="name" as="div" class="flex flex-col field-gap">
      <label for="name" class="cui-label">{{ $t('components.form.label.name') }}</label>
      <InputGroup>
        <InputText v-bind="field" :invalid="errors.length > 0" :loading="isLoading" type="text" />
      </InputGroup>

      <Transition name="fade">
        <ErrorMessage name="name" class="cui-input-error" />
      </Transition>
    </Field>

    <Divider class="m-0 py-3" />

    <div class="flex flex-col gap-6 justify-center">
      <Transition name="fade">
        <span v-if="noViewSelected" class="text-red-500 text-center mb-5">{{ $t('components.form.error.no_view_selected') }}</span>
      </Transition>

      <div class="md:max-h-[450px] overflow-y-auto">
        <label class="block cui-label mb-3">{{ $t('components.form.label.views') }}</label>
        <div class="view-select-container">
          <div v-for="i in availableViews" :key="i" class="view-select-item w-full" @click="selectPreset(i)">
            <div class="view-select-item-icon w-full p-3" :class="{ 'selected-view': isPreset(i) }">
              <CuiCameraGridIconLayout :size="i" style="width: 100%; height: 100%" />
            </div>

            <span class="view-select-item-label text-muted mt-3 px-2 py-1 cui-rounded-corners" :class="{ 'selected-view-label': isPreset(i) }">{{
              $t('views.camview.camera_count', { count: i }, i)
            }}</span>
          </div>

          <div class="view-select-item w-full" @click="selectCustom">
            <div class="view-select-item-icon w-full p-3" :class="{ 'selected-view': viewForm.grid }">
              <CuiCameraGridIconLayout :size="camviewShape(CAMVIEW_CUSTOM_GRID_SIZE, customGrid)" style="width: 100%; height: 100%" />
            </div>

            <span class="view-select-item-label text-muted mt-3 px-2 py-1 cui-rounded-corners" :class="{ 'selected-view-label': viewForm.grid }">{{
              $t('views.camview.custom_grid')
            }}</span>
          </div>
        </div>

        <div v-if="viewForm.grid" class="mt-6 grid grid-cols-2 gap-4">
          <div class="flex flex-col field-gap">
            <label class="cui-label">{{ $t('views.camview.grid_rows') }}</label>
            <Select v-model="viewForm.grid.rows" :options="gridDimensions" />
          </div>
          <div class="flex flex-col field-gap">
            <label class="cui-label">{{ $t('views.camview.grid_columns') }}</label>
            <Select v-model="viewForm.grid.columns" :options="gridDimensions" />
          </div>
        </div>
      </div>
    </div>
  </Form>
</template>

<script setup lang="ts">
import { CAMVIEW_CUSTOM_GRID_SIZE, CAMVIEW_GRID_MAX_DIMENSION } from '@shared/types';
import { ErrorMessage, Field, Form } from 'vee-validate';
import { z } from 'zod';

import { deepToRaw } from '@/common/utils.js';
import { camviewShape } from '@/components/CuiCameraViewDnD/types.js';
import { userPreferencesCamviewViewsLayoutSchema } from '@/schemas/users.schema.js';

import type { DialogRefProps } from '@/composables/useCuiDialog.js';
import type { DBCamviewGrid, DBCamviewLayout, DBCamviewViewSize } from '@shared/types';
import type { CamviewFormProps } from './types.js';

const props = defineProps<CamviewFormProps>();

const { t } = useI18n();
const dialogRefProps = inject<DialogRefProps>('dialogRefProps')!;

const { form, views } = toRefs(props);
const formRef = useTemplateRef<InstanceType<typeof Form>>('formRef');
const availableViews = ref<DBCamviewViewSize[]>([1, 4, 6, 7, 9, 10, 12, 13, 15, 16, 20, 26, 32, 40, 46, 52, 58, 64]);
const noViewSelected = ref(true);
const isEditing = ref(Boolean(form.value));
const viewForm = ref<DBCamviewLayout>({
  ...(form.value ? deepToRaw(form.value) : ({ name: '', viewSize: availableViews.value[0] } as DBCamviewLayout)),
  cameras: [],
  type: 'view',
});

const gridDimensions = Array.from({ length: CAMVIEW_GRID_MAX_DIMENSION }, (_, i) => i + 1);
// the custom grid tile shows the last chosen grid, 2 x 2 until one is picked
const customGrid = ref<DBCamviewGrid>(viewForm.value.grid ? { ...viewForm.value.grid } : { rows: 2, columns: 2 });

watch(
  () => viewForm.value.grid,
  (grid) => {
    if (grid) customGrid.value = { ...grid };
  },
  { deep: true },
);

function isPreset(size: DBCamviewViewSize): boolean {
  return !viewForm.value.grid && viewForm.value.viewSize === size;
}

function selectPreset(size: DBCamviewViewSize): void {
  viewForm.value.viewSize = size;
  viewForm.value.grid = null;
}

function selectCustom(): void {
  viewForm.value.viewSize = CAMVIEW_CUSTOM_GRID_SIZE;
  viewForm.value.grid ??= { ...customGrid.value };
}

const schema = userPreferencesCamviewViewsLayoutSchema.extend({
  name: z
    .string()
    .trim()
    .min(1, t('components.form.error.name_required'))
    .refine((name) => isEditing.value || !views.value.some((view) => view.name === name), t('components.form.error.view_name_taken')),
});

const isLoading = computed(() => Boolean(dialogRefProps.loading?.value));

async function onConfirm(): Promise<DBCamviewLayout | null> {
  const result = await formRef.value?.validate();
  if (!result?.valid || noViewSelected.value) return null;
  return deepToRaw(viewForm.value);
}

watch(
  viewForm,
  (newForm) => {
    for (const [key, val] of Object.entries(newForm)) {
      formRef.value?.setFieldValue(key, val);
    }

    if (newForm.viewSize) {
      noViewSelected.value = false;
    }
  },
  { deep: true, immediate: true },
);

defineExpose({
  isLoading,
  onConfirm,
});
</script>

<style scoped>
.view-select-container {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(4, 1fr);
  gap: 30px;
}

.view-select-item {
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.view-select-item-icon {
  transition: box-shadow 0.2s;
  background: var(--border-color);
  border-radius: 8px;
}

.view-select-item-label {
  font-size: 14px;
  border-radius: 4px;
}

.view-select-item:hover .view-select-item-icon,
.selected-view {
  box-shadow: inset 0px 0px 0px 1px var(--text-primary-color);
}

.view-select-item:hover .view-select-item-label,
.selected-view-label {
  transition: background 0.2s;
  background: var(--text-primary-color);
  color: #fff !important;
}
</style>
