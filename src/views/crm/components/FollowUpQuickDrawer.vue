<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    title="写跟进"
    width="45%"
    @ok="handleSubmit"
  >
    <BasicForm @register="registerForm" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { createCrmFollowUpApi } from '/@/api/crm/CrmFollowUpApi';
  import { CrmFollowUpTargetType } from '/@/api/crm/model/CrmFollowUpModel';
  import { FOLLOW_UP_TYPE, toOptions } from '/@/views/crm/constants/crmOptions';

  /**
   * CRM 通用「快速写跟进」抽屉
   * 打开方式: openDrawer(true, { targetType, targetId })
   */
  export default defineComponent({
    name: 'CrmFollowUpQuickDrawer',
    components: { BasicDrawer, BasicForm },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      let targetType: CrmFollowUpTargetType;
      let targetId: string;

      const [registerForm, { resetFields, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: [
          {
            field: 'type',
            label: '跟进方式',
            required: true,
            component: 'Select',
            defaultValue: 0,
            componentProps: {
              options: toOptions(FOLLOW_UP_TYPE),
            },
          },
          {
            field: 'content',
            label: '跟进内容',
            required: true,
            component: 'InputTextArea',
            componentProps: {
              rows: 5,
              placeholder: '记录本次沟通要点、客户反馈、待办事项等',
            },
          },
          {
            field: 'nextFollowTime',
            label: '下次跟进时间',
            component: 'DatePicker',
            componentProps: {
              style: { width: '100%' },
              showTime: { format: 'HH:mm' },
              format: 'YYYY-MM-DD HH:mm',
              valueFormat: 'YYYY-MM-DD HH:mm:ss',
            },
          },
        ],
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        resetFields();
        setDrawerProps({ confirmLoading: false });
        targetType = data.targetType;
        targetId = data.targetId;
      });

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });
          await createCrmFollowUpApi({
            ...values,
            targetType,
            targetId,
            attachments: [],
          });
          closeDrawer();
          emit('success');
        } finally {
          setDrawerProps({ confirmLoading: false });
        }
      }

      return { registerDrawer, registerForm, handleSubmit };
    },
  });
</script>
