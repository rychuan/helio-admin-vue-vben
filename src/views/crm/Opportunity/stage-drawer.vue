<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    :title="getTitle"
    width="40%"
    @ok="handleSubmit"
  >
    <BasicForm @register="registerForm" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref, computed, unref } from 'vue';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { FormSchema } from '/@/components/Table';
  import { OPPORTUNITY_STAGE, toOptions } from '/@/views/crm/constants/crmOptions';
  import { updateCrmOpportunityStageApi } from '/@/api/crm/CrmOpportunityApi';
  import { CrmOpportunityStageForm } from '/@/api/crm/model/CrmOpportunityModel';

  // 赢单：需填写实际成交金额
  const winSchema: FormSchema[] = [
    {
      field: 'actualAmount',
      label: '实际成交金额',
      required: true,
      component: 'InputNumber',
      componentProps: {
        min: 0,
        precision: 2,
        prefix: '¥',
        style: { width: '100%' },
      },
    },
    {
      field: 'stage',
      label: '目标阶段',
      component: 'RadioButtonGroup',
      defaultValue: 4,
      componentProps: {
        options: toOptions(OPPORTUNITY_STAGE),
        disabled: true,
      },
    },
  ];

  // 输单：需填写输单原因
  const loseSchema: FormSchema[] = [
    {
      field: 'loseReason',
      label: '输单原因',
      required: true,
      component: 'InputTextArea',
      componentProps: {
        rows: 4,
      },
    },
    {
      field: 'stage',
      label: '目标阶段',
      component: 'RadioButtonGroup',
      defaultValue: 5,
      componentProps: {
        options: toOptions(OPPORTUNITY_STAGE),
        disabled: true,
      },
    },
  ];

  /**
   * 商机赢单/输单抽屉
   * 打开方式: openDrawer(true, { record, mode: 'win' | 'lose' })
   */
  export default defineComponent({
    name: 'CrmOpportunityStageDrawer',
    components: { BasicDrawer, BasicForm },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const mode = ref<'win' | 'lose'>('win');
      let recordId: string;

      const [registerForm, { resetFields, setFieldsValue, resetSchema, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: winSchema,
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        mode.value = data.mode === 'lose' ? 'lose' : 'win';
        recordId = data.record.id;

        await resetSchema(unref(mode) === 'win' ? winSchema : loseSchema);
        await resetFields();
        setDrawerProps({ confirmLoading: false });

        // 目标阶段固定：赢单=4，输单=5(resetSchema 不会重新应用 defaultValue，需显式赋值)
        await setFieldsValue({ stage: unref(mode) === 'win' ? 4 : 5 });
      });

      const getTitle = computed(() => (unref(mode) === 'win' ? '确认赢单' : '确认输单'));

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });

          const form: CrmOpportunityStageForm =
            unref(mode) === 'win'
              ? { stage: 4, actualAmount: values.actualAmount }
              : { stage: 5, loseReason: values.loseReason };
          await updateCrmOpportunityStageApi(recordId, form);

          closeDrawer();
          emit('success');
        } finally {
          setDrawerProps({ confirmLoading: false });
        }
      }

      return { registerDrawer, registerForm, getTitle, handleSubmit };
    },
  });
</script>
