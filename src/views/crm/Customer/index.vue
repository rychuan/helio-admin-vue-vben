<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <!--    新增按钮    -->
        <a-button v-if="hasPermission('CrmCustomer:create')" type="primary" @click="handleInsert">
          新增
        </a-button>
        <!--    批量分配按钮    -->
        <a-button v-if="hasPermission('CrmCustomer:assign')" @click="handleBatchAssign">
          批量分配
        </a-button>
        <!--    批量放入公海按钮    -->
        <a-button v-if="hasPermission('CrmCustomer:release')" danger @click="handleBatchRelease">
          批量放入公海
        </a-button>
      </template>
      <template #action="{ record }">
        <!--   每行最右侧一列的工具栏   -->
        <TableAction
          :actions="[
            {
              tooltip: '详情',
              show: hasPermission('CrmCustomer:retrieve'),
              icon: 'ant-design:eye-outlined',
              onClick: handleRetrieveDetail.bind(null, record),
            },
            {
              tooltip: '编辑',
              show: hasPermission('CrmCustomer:update'),
              icon: 'clarity:note-edit-line',
              onClick: handleUpdate.bind(null, record),
            },
            {
              tooltip: '分配',
              show: hasPermission('CrmCustomer:assign'),
              icon: 'ant-design:user-add-outlined',
              onClick: handleAssign.bind(null, record),
            },
            {
              tooltip: '放入公海',
              show: hasPermission('CrmCustomer:release'),
              icon: 'ant-design:cloud-upload-outlined',
              color: 'warning',
              popConfirm: {
                title: '放入公海后将清除负责人，是否确认？',
                confirm: handleRelease.bind(null, record),
              },
            },
            {
              tooltip: '删除',
              show: hasPermission('CrmCustomer:delete'),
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
    <CrmCustomerDetailDrawer @register="registerDetailDrawer" @success="handleSuccess" />
    <!--  编辑侧边抽屉  -->
    <CrmCustomerUpdateDrawer @register="registerUpdateDrawer" @success="handleSuccess" />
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
    assignCrmCustomerApi,
    deleteCrmCustomerApi,
    listCrmCustomerApi,
    releaseCrmCustomerApi,
  } from '/@/api/crm/CrmCustomerApi';
  import CrmCustomerDetailDrawer from './detail-drawer.vue';
  import CrmCustomerUpdateDrawer from './update-drawer.vue';
  import AssignDrawer from '/@/views/crm/components/AssignDrawer.vue';

  export default defineComponent({
    name: 'CrmCustomerIndex',
    components: {
      BasicTable,
      TableAction,
      CrmCustomerDetailDrawer,
      CrmCustomerUpdateDrawer,
      AssignDrawer,
    },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();
      // 新增/编辑
      const [registerUpdateDrawer, { openDrawer: openUpdateDrawer }] = useDrawer();
      // 分配
      const [registerAssignDrawer, { openDrawer: openAssignDrawer }] = useDrawer();

      const [registerTable, { reload, getSelectRows }] = useTable({
        title: '客户管理',
        api: listCrmCustomerApi,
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

      async function handleDelete(record: Recordable) {
        await deleteCrmCustomerApi([record.id]);
        await reload();
      }

      async function handleRelease(record: Recordable) {
        await releaseCrmCustomerApi([record.id]);
        await reload();
      }

      function handleSuccess() {
        reload();
      }

      function handleAssign(record: Recordable) {
        openAssignDrawer(true, {
          record,
          assignApi: assignCrmCustomerApi,
        });
      }

      // 校验至少选择一条数据，返回选中ID列表
      function getSelectedIds(): string[] | null {
        const records = getSelectRows();
        if (records.length < 1) {
          notification.error({
            message: '错误',
            description: '请至少选择一条数据',
            duration: 2,
          });
          return null;
        }
        return records.map((item) => item.id);
      }

      function handleBatchAssign() {
        const ids = getSelectedIds();
        if (!ids) {
          return;
        }
        openAssignDrawer(true, {
          record: { id: ids[0] },
          assignApi: async (_id: string, form) => {
            await Promise.all(ids.map((id) => assignCrmCustomerApi(id, form)));
          },
        });
      }

      async function handleBatchRelease() {
        const ids = getSelectedIds();
        if (!ids) {
          return;
        }
        await releaseCrmCustomerApi(ids);
        await reload();
      }

      return {
        hasPermission,
        registerTable,
        registerDetailDrawer,
        registerUpdateDrawer,
        registerAssignDrawer,
        handleRetrieveDetail,
        handleInsert,
        handleUpdate,
        handleDelete,
        handleRelease,
        handleSuccess,
        handleAssign,
        handleBatchAssign,
        handleBatchRelease,
      };
    },
  });
</script>
