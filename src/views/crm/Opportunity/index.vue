<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <!--    新增按钮    -->
        <a-button
          v-if="hasPermission('CrmOpportunity:create')"
          type="primary"
          @click="handleInsert"
        >
          新增
        </a-button>
      </template>
      <template #action="{ record }">
        <!--   每行最右侧一列的工具栏   -->
        <TableAction
          :actions="[
            {
              tooltip: '详情',
              show: hasPermission('CrmOpportunity:retrieve'),
              icon: 'ant-design:eye-outlined',
              onClick: handleRetrieveDetail.bind(null, record),
            },
            {
              tooltip: '编辑',
              show: hasPermission('CrmOpportunity:update'),
              icon: 'clarity:note-edit-line',
              ifShow: record.stage < 4,
              onClick: handleUpdate.bind(null, record),
            },
            {
              tooltip: '分配',
              show: hasPermission('CrmOpportunity:assign'),
              icon: 'ant-design:user-add-outlined',
              onClick: handleAssign.bind(null, record),
            },
            {
              tooltip: '推进阶段',
              show: hasPermission('CrmOpportunity:stage'),
              icon: 'ant-design:arrow-right-outlined',
              ifShow: record.stage < 3,
              onClick: handleAdvanceStage.bind(null, record),
            },
            {
              tooltip: '赢单',
              show: hasPermission('CrmOpportunity:win'),
              icon: 'ant-design:check-circle-outlined',
              color: 'success',
              ifShow: record.stage < 4,
              onClick: handleWin.bind(null, record),
            },
            {
              tooltip: '输单',
              show: hasPermission('CrmOpportunity:lose'),
              icon: 'ant-design:close-circle-outlined',
              color: 'error',
              ifShow: record.stage < 4,
              onClick: handleLose.bind(null, record),
            },
            {
              tooltip: '删除',
              show: hasPermission('CrmOpportunity:delete'),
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
    <CrmOpportunityDetailDrawer @register="registerDetailDrawer" @success="handleSuccess" />
    <!--  编辑侧边抽屉  -->
    <CrmOpportunityUpdateDrawer @register="registerUpdateDrawer" @success="handleSuccess" />
    <!--  赢单/输单侧边抽屉  -->
    <CrmOpportunityStageDrawer @register="registerStageDrawer" @success="handleSuccess" />
    <!--  分配侧边抽屉(通用)  -->
    <AssignDrawer @register="registerAssignDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { BasicTable, TableAction, useTable } from '/@/components/Table';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import { columns, queryFormSchema } from './data';
  import {
    assignCrmOpportunityApi,
    deleteCrmOpportunityApi,
    listCrmOpportunityApi,
    updateCrmOpportunityStageApi,
  } from '/@/api/crm/CrmOpportunityApi';
  import CrmOpportunityDetailDrawer from './detail-drawer.vue';
  import CrmOpportunityUpdateDrawer from './update-drawer.vue';
  import CrmOpportunityStageDrawer from './stage-drawer.vue';
  import AssignDrawer from '/@/views/crm/components/AssignDrawer.vue';

  export default defineComponent({
    name: 'CrmOpportunityIndex',
    components: {
      BasicTable,
      TableAction,
      CrmOpportunityDetailDrawer,
      CrmOpportunityUpdateDrawer,
      CrmOpportunityStageDrawer,
      AssignDrawer,
    },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();
      // 新增/编辑
      const [registerUpdateDrawer, { openDrawer: openUpdateDrawer }] = useDrawer();
      // 赢单/输单
      const [registerStageDrawer, { openDrawer: openStageDrawer }] = useDrawer();
      // 分配
      const [registerAssignDrawer, { openDrawer: openAssignDrawer }] = useDrawer();

      const [registerTable, { reload }] = useTable({
        title: '商机管理',
        api: listCrmOpportunityApi,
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
          width: 240,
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

      function handleAssign(record: Recordable) {
        openAssignDrawer(true, {
          record,
          assignApi: assignCrmOpportunityApi,
        });
      }

      // 推进到下一阶段(赢单需填写成交金额，通过赢单抽屉处理，故仅允许推进到商务谈判阶段)
      async function handleAdvanceStage(record: Recordable) {
        await updateCrmOpportunityStageApi(record.id, { stage: record.stage + 1 });
        await reload();
      }

      function handleWin(record: Recordable) {
        openStageDrawer(true, { record, mode: 'win' });
      }

      function handleLose(record: Recordable) {
        openStageDrawer(true, { record, mode: 'lose' });
      }

      async function handleDelete(record: Recordable) {
        await deleteCrmOpportunityApi([record.id]);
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
        registerStageDrawer,
        registerAssignDrawer,
        handleRetrieveDetail,
        handleInsert,
        handleUpdate,
        handleAssign,
        handleAdvanceStage,
        handleWin,
        handleLose,
        handleDelete,
        handleSuccess,
      };
    },
  });
</script>
