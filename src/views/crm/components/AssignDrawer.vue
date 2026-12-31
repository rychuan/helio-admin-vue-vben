<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    title="分配负责人"
    width="40%"
    @ok="handleSubmit"
  >
    <BasicForm @register="registerForm" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { listSysUserApi } from '/@/api/sys/SysUserApi';
  import { CrmAssignForm } from '/@/api/crm/model/crmBaseModel';

  /**
   * CRM 通用「分配负责人」抽屉
   * 打开方式: openDrawer(true, { record, assignApi })
   * assignApi: (id: string, form: CrmAssignForm) => Promise<void>
   */
  export default defineComponent({
    name: 'CrmAssignDrawer',
    components: { BasicDrawer, BasicForm },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      let recordId: string;
      let assignApi: (id: string, form: CrmAssignForm) => Promise<void>;

      const [registerForm, { resetFields, setFieldsValue, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: [
          {
            field: 'userId',
            label: '负责人',
            required: true,
            component: 'ApiSelect',
            componentProps: {
              api: listSysUserApi,
              params: { pageNum: 1, pageSize: 10000 },
              labelField: 'nickname',
              valueField: 'id',
              resultField: 'records',
              showSearch: true,
              optionFilterProp: 'label',
            },
          },
        ],
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        resetFields();
        setDrawerProps({ confirmLoading: false });
        recordId = data.record.id;
        assignApi = data.assignApi;
        setFieldsValue({ userId: data.record.ownerUserId || undefined });
      });

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });
          await assignApi(recordId, { userId: values.userId });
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
