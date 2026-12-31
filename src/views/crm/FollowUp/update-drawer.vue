<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    :title="getTitle"
    width="45%"
    @ok="handleSubmit"
  >
    <BasicForm @register="registerForm" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref, computed, unref } from 'vue';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { insertOrUpdateFormSchema } from '/@/views/crm/FollowUp/data';
  import { createCrmFollowUpApi, updateCrmFollowUpApi } from '/@/api/crm/CrmFollowUpApi';
  import {
    CrmFollowUpInsertOrUpdateForm,
    CrmFollowUpTargetType,
  } from '/@/api/crm/model/CrmFollowUpModel';

  export default defineComponent({
    name: 'CrmFollowUpUpdateDrawer',
    components: { BasicDrawer, BasicForm },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const isUpdateView = ref(true);
      let recordId: string;

      const [registerForm, { resetFields, setFieldsValue, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: insertOrUpdateFormSchema,
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        resetFields();
        setDrawerProps({ confirmLoading: false });
        isUpdateView.value = !!data?.isUpdateView;

        if (unref(isUpdateView)) {
          const { targetType } = data.record;
          // 表单中跟进对象是按类型拆分的 xxxId 字段，这里把 targetId 回填到对应字段
          setFieldsValue({
            ...data.record,
            [`${targetType}Id`]: data.record.targetId,
          });
        }
        recordId = data.record?.id || null;
      });

      const getTitle = computed(() => (!unref(isUpdateView) ? '新增跟进' : '编辑跟进'));

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });

          const targetType = values.targetType as CrmFollowUpTargetType;
          // 后端只接收 targetId，把选中的 xxxId 映射过去
          const form: CrmFollowUpInsertOrUpdateForm = {
            targetType,
            targetId: values[`${targetType}Id`],
            type: values.type,
            content: values.content,
            nextFollowTime: values.nextFollowTime,
            attachments: [],
          };

          if (recordId) {
            await updateCrmFollowUpApi(recordId, form);
          } else {
            await createCrmFollowUpApi(form);
          }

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
