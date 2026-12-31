<template>
  <BasicDrawer v-bind="$attrs" @register="registerDrawer" title="产品详情" width="50%">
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
  import { retrieveCrmProductApi } from '/@/api/crm/CrmProductApi';

  export default defineComponent({
    name: 'CrmProductDetailDrawer',
    components: { BasicDrawer, Description },
    emits: ['success', 'register'],
    setup() {
      const record = ref<Recordable>({});

      const [registerDrawer] = useDrawerInner(async (data) => {
        record.value = await retrieveCrmProductApi(data.record.id);
      });

      return {
        registerDrawer,
        record,
        retrieveDetailFormSchema,
      };
    },
  });
</script>
