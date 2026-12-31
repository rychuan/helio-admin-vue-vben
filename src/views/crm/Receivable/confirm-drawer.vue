<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    title="确认回款"
    width="40%"
    @ok="handleSubmit"
  >
    <Description
      size="large"
      title=""
      :bordered="true"
      :column="2"
      :data="record"
      :schema="confirmDescSchema"
    />
    <BasicForm @register="registerForm" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref } from 'vue';
  import dayjs from 'dayjs';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { Description } from '/@/components/Description';
  import { confirmDescSchema, confirmFormSchema } from '/@/views/crm/Receivable/data';
  import { confirmCrmReceivableApi } from '/@/api/crm/CrmReceivableApi';

  /**
   * 确认回款抽屉
   * 打开方式: openDrawer(true, { record })
   */
  export default defineComponent({
    name: 'CrmReceivableConfirmDrawer',
    components: { BasicDrawer, BasicForm, Description },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const record = ref<Recordable>({});
      let recordId: string;

      const [registerForm, { resetFields, setFieldsValue, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: confirmFormSchema,
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        resetFields();
        setDrawerProps({ confirmLoading: false });
        record.value = data.record;
        recordId = data.record.id;

        // 默认全额回款，回款日期为当天
        setFieldsValue({
          actualAmount: data.record.amount,
          actualDate: dayjs().format('YYYY-MM-DD'),
        });
      });

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });

          await confirmCrmReceivableApi(recordId, values);

          closeDrawer();
          emit('success');
        } finally {
          setDrawerProps({ confirmLoading: false });
        }
      }

      return { registerDrawer, registerForm, record, confirmDescSchema, handleSubmit };
    },
  });
</script>
