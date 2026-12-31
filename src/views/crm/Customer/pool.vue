<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <!--    批量领取按钮    -->
        <a-button
          v-if="hasPermission('CrmCustomer:claim')"
          type="primary"
          @click="handleBatchClaim"
        >
          批量领取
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
              tooltip: '领取',
              show: hasPermission('CrmCustomer:claim'),
              icon: 'ant-design:user-add-outlined',
              color: 'success',
              popConfirm: {
                title: '领取后将成为该客户的负责人，是否确认？',
                confirm: handleClaim.bind(null, record),
              },
            },
          ]"
        />
      </template>
    </BasicTable>
    <!--  详情侧边抽屉  -->
    <CrmCustomerDetailDrawer @register="registerDetailDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue';
  import { notification } from 'ant-design-vue';
  import { BasicTable, TableAction, useTable } from '/@/components/Table';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import { poolColumns, poolQueryFormSchema } from './data';
  import { claimCrmCustomerApi, listCrmCustomerPoolApi } from '/@/api/crm/CrmCustomerApi';
  import CrmCustomerDetailDrawer from './detail-drawer.vue';

  /**
   * 客户公海
   * 没有负责人的客户统一放置在公海，销售可自行领取
   */
  export default defineComponent({
    name: 'CrmCustomerPool',
    components: {
      BasicTable,
      TableAction,
      CrmCustomerDetailDrawer,
    },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();

      const [registerTable, { reload, getSelectRows }] = useTable({
        title: '客户公海',
        api: listCrmCustomerPoolApi,
        columns: poolColumns,
        formConfig: {
          labelWidth: 80,
          schemas: poolQueryFormSchema,
        },
        useSearchForm: true,
        showTableSetting: true,
        bordered: true,
        showIndexColumn: false,
        actionColumn: {
          width: 120,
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

      async function handleClaim(record: Recordable) {
        await claimCrmCustomerApi([record.id]);
        await reload();
      }

      function handleSuccess() {
        reload();
      }

      async function handleBatchClaim() {
        const records = getSelectRows();
        if (records.length < 1) {
          notification.error({
            message: '错误',
            description: '请至少选择一条数据',
            duration: 2,
          });
          return;
        }
        await claimCrmCustomerApi(records.map((item) => item.id));
        await reload();
      }

      return {
        hasPermission,
        registerTable,
        registerDetailDrawer,
        handleRetrieveDetail,
        handleClaim,
        handleSuccess,
        handleBatchClaim,
      };
    },
  });
</script>
