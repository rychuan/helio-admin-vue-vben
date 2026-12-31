<template>
  <BasicDrawer v-bind="$attrs" @register="registerDrawer" title="回款详情" width="50%">
    <Description
      size="large"
      title=""
      :bordered="true"
      :column="2"
      :data="record"
      :schema="retrieveDetailFormSchema"
    />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref } from 'vue';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { Description } from '/@/components/Description';
  import { retrieveDetailFormSchema } from './data';
  import { retrieveCrmReceivableApi } from '/@/api/crm/CrmReceivableApi';

  export default defineComponent({
    name: 'CrmReceivableDetailDrawer',
    components: { BasicDrawer, Description },
    emits: ['success', 'register'],
    setup() {
      const record = ref<Recordable>({});

      const [registerDrawer] = useDrawerInner(async (data) => {
        record.value = await retrieveCrmReceivableApi(data.record.id);
      });

      return {
        registerDrawer,
        record,
        retrieveDetailFormSchema,
      };
    },
  });
</script>
