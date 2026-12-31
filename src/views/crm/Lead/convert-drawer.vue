<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    title="线索转化"
    width="45%"
    @ok="handleSubmit"
  >
    <p class="text-warning">
      转化后线索状态将变为「已转化」，公司、联系人、来源、行业等信息会带入新建的客户；可同时创建一条商机。
    </p>
    <BasicForm @register="registerForm" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { notification } from 'ant-design-vue';
  import { convertFormSchema } from '/@/views/crm/Lead/data';
  import { convertCrmLeadApi } from '/@/api/crm/CrmLeadApi';
  import { CrmLeadConvertForm } from '/@/api/crm/model/CrmLeadModel';

  export default defineComponent({
    name: 'CrmLeadConvertDrawer',
    components: { BasicDrawer, BasicForm },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      let recordId: string;

      const [registerForm, { resetFields, setFieldsValue, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: convertFormSchema,
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        resetFields();
        setDrawerProps({ confirmLoading: false });
        recordId = data.record.id;
        setFieldsValue({
          opportunityName: `${data.record.companyName || data.record.name}-商机`,
        });
      });

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });

          const form: CrmLeadConvertForm = {
            createCustomer: !!values.createCustomer,
            createOpportunity: !!values.createOpportunity,
            customerId: values.createCustomer ? undefined : values.customerId,
            opportunityName: values.createOpportunity ? values.opportunityName : undefined,
            opportunityAmount: values.createOpportunity ? values.opportunityAmount : undefined,
          };
          await convertCrmLeadApi(recordId, form);

          notification.success({
            message: '成功',
            description: '线索已转化',
            duration: 3,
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
<style scoped>
  .text-warning {
    color: #faad14;
    margin-bottom: 16px;
  }
</style>
