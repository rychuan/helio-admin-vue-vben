<template>
  <BasicDrawer v-bind="$attrs" @register="registerDrawer" title="合同详情" width="55%">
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
  import { retrieveCrmContractApi } from '/@/api/crm/CrmContractApi';

  export default defineComponent({
    name: 'CrmContractDetailDrawer',
    components: { BasicDrawer, Description },
    emits: ['success', 'register'],
    setup() {
      const record = ref<Recordable>({});

      const [registerDrawer] = useDrawerInner(async (data) => {
        record.value = await retrieveCrmContractApi(data.record.id);
      });

      return {
        registerDrawer,
        record,
        retrieveDetailFormSchema,
      };
    },
  });
</script>
