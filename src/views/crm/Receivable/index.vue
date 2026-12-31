<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <!--    新增按钮    -->
        <a-button v-if="hasPermission('CrmReceivable:create')" type="primary" @click="handleInsert">
          新增
        </a-button>
      </template>
      <template #action="{ record }">
        <!--   每行最右侧一列的工具栏   -->
        <TableAction
          :actions="[
            {
              tooltip: '详情',
              show: hasPermission('CrmReceivable:retrieve'),
              icon: 'ant-design:eye-outlined',
              onClick: handleRetrieveDetail.bind(null, record),
            },
            {
              tooltip: '编辑',
              show: hasPermission('CrmReceivable:update'),
              icon: 'clarity:note-edit-line',
              ifShow: record.status !== 1,
              onClick: handleUpdate.bind(null, record),
            },
            {
              tooltip: '确认回款',
              show: hasPermission('CrmReceivable:confirm'),
              icon: 'ant-design:check-circle-outlined',
              color: 'success',
              ifShow: record.status !== 1,
              onClick: handleConfirm.bind(null, record),
            },
            {
              tooltip: '删除',
              show: hasPermission('CrmReceivable:delete'),
              icon: 'ant-design:delete-outlined',
              color: 'error',
              ifShow: record.status !== 1,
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
    <CrmReceivableDetailDrawer @register="registerDetailDrawer" @success="handleSuccess" />
    <!--  编辑侧边抽屉  -->
    <CrmReceivableUpdateDrawer @register="registerUpdateDrawer" @success="handleSuccess" />
    <!--  确认回款侧边抽屉  -->
    <CrmReceivableConfirmDrawer @register="registerConfirmDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { BasicTable, TableAction, useTable } from '/@/components/Table';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import { columns, queryFormSchema } from './data';
  import { deleteCrmReceivableApi, listCrmReceivableApi } from '/@/api/crm/CrmReceivableApi';
  import CrmReceivableDetailDrawer from './detail-drawer.vue';
  import CrmReceivableUpdateDrawer from './update-drawer.vue';
  import CrmReceivableConfirmDrawer from './confirm-drawer.vue';

  export default defineComponent({
    name: 'CrmReceivableIndex',
    components: {
      BasicTable,
      TableAction,
      CrmReceivableDetailDrawer,
      CrmReceivableUpdateDrawer,
      CrmReceivableConfirmDrawer,
    },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();
      // 新增/编辑
      const [registerUpdateDrawer, { openDrawer: openUpdateDrawer }] = useDrawer();
      // 确认回款
      const [registerConfirmDrawer, { openDrawer: openConfirmDrawer }] = useDrawer();

      const [registerTable, { reload }] = useTable({
        title: '回款管理',
        api: listCrmReceivableApi,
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

      function handleConfirm(record: Recordable) {
        openConfirmDrawer(true, { record });
      }

      async function handleDelete(record: Recordable) {
        await deleteCrmReceivableApi([record.id]);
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
        registerConfirmDrawer,
        handleRetrieveDetail,
        handleInsert,
        handleUpdate,
        handleConfirm,
        handleDelete,
        handleSuccess,
      };
    },
  });
</script>
