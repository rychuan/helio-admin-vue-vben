<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <!--    新增按钮    -->
        <a-button v-if="hasPermission('CrmProduct:create')" type="primary" @click="handleInsert">
          新增
        </a-button>
      </template>
      <template #action="{ record }">
        <!--   每行最右侧一列的工具栏   -->
        <TableAction
          :actions="[
            {
              tooltip: '详情',
              show: hasPermission('CrmProduct:retrieve'),
              icon: 'ant-design:eye-outlined',
              onClick: handleRetrieveDetail.bind(null, record),
            },
            {
              tooltip: '编辑',
              show: hasPermission('CrmProduct:update'),
              icon: 'clarity:note-edit-line',
              onClick: handleUpdate.bind(null, record),
            },
            {
              // 0下架 -> 上架；1上架 -> 下架
              tooltip: record.status === 0 ? '上架' : '下架',
              show: hasPermission('CrmProduct:update'),
              icon:
                record.status === 0
                  ? 'ant-design:arrow-up-outlined'
                  : 'ant-design:arrow-down-outlined',
              color: record.status === 0 ? 'success' : 'warning',
              onClick: handleToggleStatus.bind(null, record),
            },
            {
              tooltip: '删除',
              show: hasPermission('CrmProduct:delete'),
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
    <CrmProductDetailDrawer @register="registerDetailDrawer" />
    <!--  编辑侧边抽屉  -->
    <CrmProductUpdateDrawer @register="registerUpdateDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { BasicTable, TableAction, useTable } from '/@/components/Table';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import { columns, queryFormSchema } from './data';
  import {
    deleteCrmProductApi,
    listCrmProductApi,
    updateCrmProductStatusApi,
  } from '/@/api/crm/CrmProductApi';
  import CrmProductDetailDrawer from './detail-drawer.vue';
  import CrmProductUpdateDrawer from './update-drawer.vue';

  export default defineComponent({
    name: 'CrmProductIndex',
    components: {
      BasicTable,
      TableAction,
      CrmProductDetailDrawer,
      CrmProductUpdateDrawer,
    },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();
      // 新增/编辑
      const [registerUpdateDrawer, { openDrawer: openUpdateDrawer }] = useDrawer();

      const [registerTable, { reload }] = useTable({
        title: '产品管理',
        api: listCrmProductApi,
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

      // 上架/下架
      async function handleToggleStatus(record: Recordable) {
        await updateCrmProductStatusApi(record.id, record.status === 0 ? 1 : 0);
        await reload();
      }

      async function handleDelete(record: Recordable) {
        await deleteCrmProductApi([record.id]);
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
        handleRetrieveDetail,
        handleInsert,
        handleUpdate,
        handleToggleStatus,
        handleDelete,
        handleSuccess,
      };
    },
  });
</script>
