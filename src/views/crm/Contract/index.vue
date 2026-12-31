<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <!--    新增按钮    -->
        <a-button v-if="hasPermission('CrmContract:create')" type="primary" @click="handleInsert">
          新增
        </a-button>
      </template>
      <template #action="{ record }">
        <!--   每行最右侧一列的工具栏   -->
        <TableAction
          :actions="[
            {
              tooltip: '详情',
              show: hasPermission('CrmContract:retrieve'),
              icon: 'ant-design:eye-outlined',
              onClick: handleRetrieveDetail.bind(null, record),
            },
            {
              tooltip: '编辑',
              show: hasPermission('CrmContract:update'),
              icon: 'clarity:note-edit-line',
              ifShow: record.status === 0,
              onClick: handleUpdate.bind(null, record),
            },
            {
              tooltip: '提交审核',
              show: hasPermission('CrmContract:audit'),
              icon: 'ant-design:send-outlined',
              ifShow: record.status === 0,
              popConfirm: {
                title: '是否提交审核',
                confirm: handleSubmitAudit.bind(null, record),
              },
            },
            {
              tooltip: '审核',
              show: hasPermission('CrmContract:audit'),
              icon: 'ant-design:audit-outlined',
              ifShow: record.status === 1,
              onClick: handleAudit.bind(null, record),
            },
            {
              tooltip: '终止',
              show: hasPermission('CrmContract:audit'),
              icon: 'ant-design:stop-outlined',
              color: 'warning',
              ifShow: record.status === 2,
              popConfirm: {
                title: '是否确认终止合同',
                confirm: handleTerminate.bind(null, record),
              },
            },
            {
              tooltip: '删除',
              show: hasPermission('CrmContract:delete'),
              icon: 'ant-design:delete-outlined',
              color: 'error',
              ifShow: record.status === 0,
              popConfirm: {
                title: '是否确认删除',
                confirm: handleDelete.bind(null, record),
              },
            },
          ]"
        />
      </template>
    </BasicTable>
    <!--  详情侧边抽屉  -->
    <CrmContractDetailDrawer @register="registerDetailDrawer" @success="handleSuccess" />
    <!--  编辑侧边抽屉  -->
    <CrmContractUpdateDrawer @register="registerUpdateDrawer" @success="handleSuccess" />
    <!--  审核侧边抽屉  -->
    <CrmContractAuditDrawer @register="registerAuditDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { BasicTable, TableAction, useTable } from '/@/components/Table';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import { columns, queryFormSchema } from './data';
  import {
    deleteCrmContractApi,
    listCrmContractApi,
    submitCrmContractApi,
    terminateCrmContractApi,
  } from '/@/api/crm/CrmContractApi';
  import CrmContractDetailDrawer from './detail-drawer.vue';
  import CrmContractUpdateDrawer from './update-drawer.vue';
  import CrmContractAuditDrawer from './audit-drawer.vue';

  export default defineComponent({
    name: 'CrmContractIndex',
    components: {
      BasicTable,
      TableAction,
      CrmContractDetailDrawer,
      CrmContractUpdateDrawer,
      CrmContractAuditDrawer,
    },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();
      // 新增/编辑
      const [registerUpdateDrawer, { openDrawer: openUpdateDrawer }] = useDrawer();
      // 审核
      const [registerAuditDrawer, { openDrawer: openAuditDrawer }] = useDrawer();

      const [registerTable, { reload }] = useTable({
        title: '合同管理',
        api: listCrmContractApi,
        columns,
        formConfig: {
          labelWidth: 80,
          schemas: queryFormSchema,
        },
        useSearchForm: true,
        showTableSetting: true,
        bordered: true,
        showIndexColumn: false,
        actionColumn: {
          width: 160,
          title: '操作',
          dataIndex: 'action',
          slots: { customRender: 'action' },
          fixed: undefined,
        },
      });

      function handleRetrieveDetail(record: Recordable) {
        openDetailDrawer(true, { record });
      }

      function handleInsert() {
        openUpdateDrawer(true, {
          isUpdateView: false,
        });
      }

      function handleUpdate(record: Recordable) {
        openUpdateDrawer(true, {
          record,
          isUpdateView: true,
        });
      }

      // 提交审核：草稿 -> 审核中
      async function handleSubmitAudit(record: Recordable) {
        await submitCrmContractApi(record.id);
        await reload();
      }

      function handleAudit(record: Recordable) {
        openAuditDrawer(true, { record });
      }

      // 终止：履行中 -> 已终止
      async function handleTerminate(record: Recordable) {
        await terminateCrmContractApi(record.id);
        await reload();
      }

      async function handleDelete(record: Recordable) {
        await deleteCrmContractApi([record.id]);
        await reload();
      }

      function handleSuccess() {
        reload();
      }

      return {
        hasPermission,
        registerTable,
        registerDetailDrawer,
        registerUpdateDrawer,
        registerAuditDrawer,
        handleRetrieveDetail,
        handleInsert,
        handleUpdate,
        handleSubmitAudit,
        handleAudit,
        handleTerminate,
        handleDelete,
        handleSuccess,
      };
    },
  });
</script>
