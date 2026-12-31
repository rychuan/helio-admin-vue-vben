<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    title="合同审核"
    width="40%"
    @ok="handleSubmit"
  >
    <Description
      size="large"
      title=""
      :bordered="true"
      :column="2"
      :data="record"
      :schema="auditDescSchema"
    />
    <Divider orientation="left">审核意见</Divider>
    <BasicForm @register="registerForm" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref } from 'vue';
  import { Divider } from 'ant-design-vue';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { Description } from '/@/components/Description';
  import { auditDescSchema, auditFormSchema } from '/@/views/crm/Contract/data';
  import { auditCrmContractApi } from '/@/api/crm/CrmContractApi';

  /**
   * 合同审核抽屉
   * 打开方式: openDrawer(true, { record })
   */
  export default defineComponent({
    name: 'CrmContractAuditDrawer',
    components: { BasicDrawer, BasicForm, Description, Divider },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const record = ref<Recordable>({});
      let recordId: string;

      const [registerForm, { resetFields, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: auditFormSchema,
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        resetFields();
        setDrawerProps({ confirmLoading: false });
        record.value = data.record;
        recordId = data.record.id;
      });

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });

          await auditCrmContractApi(recordId, {
            approved: values.approved,
            opinion: values.opinion,
          });

          closeDrawer();
          emit('success');
        } finally {
          setDrawerProps({ confirmLoading: false });
        }
      }

      return { registerDrawer, registerForm, record, auditDescSchema, handleSubmit };
    },
  });
</script>
