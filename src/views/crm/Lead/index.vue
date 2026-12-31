<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <!--    新增按钮    -->
        <a-button v-if="hasPermission('CrmLead:create')" type="primary" @click="handleInsert">
          新增
        </a-button>
        <!--    批量分配按钮    -->
        <a-button v-if="hasPermission('CrmLead:assign')" @click="handleBatchAssign">
          批量分配
        </a-button>
      </template>
      <template #action="{ record }">
        <!--   每行最右侧一列的工具栏   -->
        <TableAction
          :actions="[
            {
              tooltip: '详情',
              show: hasPermission('CrmLead:retrieve'),
              icon: 'ant-design:eye-outlined',
              onClick: handleRetrieveDetail.bind(null, record),
            },
            {
              tooltip: '编辑',
              show: hasPermission('CrmLead:update'),
              icon: 'clarity:note-edit-line',
              onClick: handleUpdate.bind(null, record),
            },
            {
              tooltip: '转化',
              show: hasPermission('CrmLead:convert') && isConvertible(record),
              icon: 'ant-design:swap-outlined',
              color: 'success',
              onClick: handleConvert.bind(null, record),
            },
            {
              tooltip: '分配',
              show: hasPermission('CrmLead:assign'),
              icon: 'ant-design:user-add-outlined',
              onClick: handleAssign.bind(null, record),
            },
            {
              tooltip: '标记无效',
              show: hasPermission('CrmLead:update') && isConvertible(record),
              icon: 'ant-design:stop-outlined',
              color: 'warning',
              popConfirm: {
                title: '是否确认标记为无效',
                confirm: handleMarkInvalid.bind(null, record),
              },
            },
            {
              tooltip: '删除',
              show: hasPermission('CrmLead:delete'),
              icon: 'ant-design:delete-outlined',
              color: 'error',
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
    <CrmLeadDetailDrawer @register="registerDetailDrawer" @success="handleSuccess" />
    <!--  编辑侧边抽屉  -->
    <CrmLeadUpdateDrawer @register="registerUpdateDrawer" @success="handleSuccess" />
    <!--  转化侧边抽屉  -->
    <CrmLeadConvertDrawer @register="registerConvertDrawer" @success="handleSuccess" />
    <!--  分配侧边抽屉(通用)  -->
    <AssignDrawer @register="registerAssignDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { notification } from 'ant-design-vue';
  import { BasicTable, TableAction, useTable } from '/@/components/Table';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import { columns, queryFormSchema } from './data';
  import {
    assignCrmLeadApi,
    deleteCrmLeadApi,
    listCrmLeadApi,
    updateCrmLeadStatusApi,
  } from '/@/api/crm/CrmLeadApi';
  import CrmLeadDetailDrawer from './detail-drawer.vue';
  import CrmLeadUpdateDrawer from './update-drawer.vue';
  import CrmLeadConvertDrawer from './convert-drawer.vue';
  import AssignDrawer from '/@/views/crm/components/AssignDrawer.vue';

  export default defineComponent({
    name: 'CrmLeadIndex',
    components: {
      BasicTable,
      TableAction,
      CrmLeadDetailDrawer,
      CrmLeadUpdateDrawer,
      CrmLeadConvertDrawer,
      AssignDrawer,
    },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();
      // 新增/编辑
      const [registerUpdateDrawer, { openDrawer: openUpdateDrawer }] = useDrawer();
      // 转化
      const [registerConvertDrawer, { openDrawer: openConvertDrawer }] = useDrawer();
      // 分配
      const [registerAssignDrawer, { openDrawer: openAssignDrawer }] = useDrawer();

      const [registerTable, { reload, getSelectRows }] = useTable({
        title: '线索管理',
        api: listCrmLeadApi,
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
          width: 180,
          title: '操作',
          dataIndex: 'action',
          slots: { customRender: 'action' },
          fixed: undefined,
        },
        rowSelection: {
          type: 'checkbox',
        },
      });

      // 待处理/跟进中的线索才可转化或标记无效
      function isConvertible(record: Recordable) {
        return record.status === 0 || record.status === 1;
      }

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

      function handleConvert(record: Recordable) {
        openConvertDrawer(true, { record });
      }

      async function handleDelete(record: Recordable) {
        await deleteCrmLeadApi([record.id]);
        await reload();
      }

      async function handleMarkInvalid(record: Recordable) {
        await updateCrmLeadStatusApi(record.id, { status: 3 });
        await reload();
      }

      function handleSuccess() {
        reload();
      }

      function handleAssign(record: Recordable) {
        openAssignDrawer(true, {
          record,
          assignApi: assignCrmLeadApi,
        });
      }

      function handleBatchAssign() {
        const records = getSelectRows();
        if (records.length < 1) {
          notification.error({
            message: '错误',
            description: '请至少选择一条数据',
            duration: 2,
          });
          return;
        }
        const ids = records.map((item) => item.id);
        openAssignDrawer(true, {
          record: { id: ids[0] },
          assignApi: async (_id: string, form) => {
            await Promise.all(ids.map((id) => assignCrmLeadApi(id, form)));
          },
        });
      }

      return {
        hasPermission,
        registerTable,
        registerDetailDrawer,
        registerUpdateDrawer,
        registerConvertDrawer,
        registerAssignDrawer,
        isConvertible,
        handleRetrieveDetail,
        handleInsert,
        handleUpdate,
        handleConvert,
        handleDelete,
        handleMarkInvalid,
        handleSuccess,
        handleAssign,
        handleBatchAssign,
      };
    },
  });
</script>
