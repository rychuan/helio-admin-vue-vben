<template>
  <BasicDrawer v-bind="$attrs" @register="registerDrawer" title="联系人详情" width="50%">
    <Description
      size="large"
      title=""
      :bordered="true"
      :column="2"
      :data="record"
      :schema="retrieveDetailFormSchema"
    />
    <Divider orientation="left">跟进记录</Divider>
    <FollowUpList
      v-if="record.id"
      :targetType="'contact'"
      :targetId="record.id"
      @change="handleFollowUpChange"
    />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref } from 'vue';
  import { Divider } from 'ant-design-vue';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { Description } from '/@/components/Description';
  import { retrieveDetailFormSchema } from './data';
  import { retrieveCrmContactApi } from '/@/api/crm/CrmContactApi';
  import FollowUpList from '/@/views/crm/components/FollowUpList.vue';

  export default defineComponent({
    name: 'CrmContactDetailDrawer',
    components: { BasicDrawer, Description, FollowUpList, Divider },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const record = ref<Recordable>({});

      const [registerDrawer] = useDrawerInner(async (data) => {
        record.value = await retrieveCrmContactApi(data.record.id);
      });

      function handleFollowUpChange() {
        emit('success');
      }

      return {
        registerDrawer,
        record,
        retrieveDetailFormSchema,
        handleFollowUpChange,
      };
    },
  });
</script>
