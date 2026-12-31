<template>
  <div>
    <BasicTable @register="registerTable">
      <template #toolbar>
        <a-button
          v-if="hasPermission('CrmFollowUp:create')"
          type="primary"
          @click="handleQuickInsert"
        >
          写跟进
        </a-button>
      </template>
      <template #action="{ record }">
        <TableAction
          :actions="[
            {
              tooltip: '删除',
              show: hasPermission('CrmFollowUp:delete'),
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
    <FollowUpQuickDrawer @register="registerQuickDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent, PropType } from 'vue';
  import { BasicTable, TableAction, useTable } from '/@/components/Table';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import { listCrmFollowUpApi, deleteCrmFollowUpApi } from '/@/api/crm/CrmFollowUpApi';
  import { CrmFollowUpTargetType } from '/@/api/crm/model/CrmFollowUpModel';
  import { FOLLOW_UP_TYPE, renderOptionTag } from '/@/views/crm/constants/crmOptions';
  import FollowUpQuickDrawer from './FollowUpQuickDrawer.vue';

  /**
   * CRM 通用「跟进记录列表」
   * 以 props.targetType + props.targetId 过滤，用于客户/商机等详情页内嵌
   */
  export default defineComponent({
    name: 'CrmFollowUpList',
    components: { BasicTable, TableAction, FollowUpQuickDrawer },
    props: {
      targetType: {
        type: String as PropType<CrmFollowUpTargetType>,
        required: true,
      },
      targetId: {
        type: String,
        required: true,
      },
    },
    emits: ['change'],
    setup(props, { emit }) {
      const [registerQuickDrawer, { openDrawer: openQuickDrawer }] = useDrawer();

      const [registerTable, { reload }] = useTable({
        api: listCrmFollowUpApi,
        searchInfo: {
          targetType: props.targetType,
          targetId: props.targetId,
        },
        columns: [
          {
            title: '跟进方式',
            dataIndex: 'type',
            width: 80,
            customRender: renderOptionTag(FOLLOW_UP_TYPE),
          },
          {
            title: '跟进内容',
            dataIndex: 'content',
          },
          {
            title: '记录人',
            dataIndex: 'ownerUserName',
            width: 100,
          },
          {
            title: '跟进时间',
            dataIndex: 'followTime',
            width: 160,
          },
          {
            title: '下次跟进时间',
            dataIndex: 'nextFollowTime',
            width: 160,
          },
        ],
        useSearchForm: false,
        showTableSetting: false,
        bordered: true,
        showIndexColumn: false,
        pagination: { pageSize: 10 },
        actionColumn: {
          width: 80,
          title: '操作',
          dataIndex: 'action',
          slots: { customRender: 'action' },
          fixed: undefined,
        },
      });

      function handleQuickInsert() {
        openQuickDrawer(true, {
          targetType: props.targetType,
          targetId: props.targetId,
        });
      }

      async function handleDelete(record: Recordable) {
        await deleteCrmFollowUpApi([record.id]);
        await reload();
        emit('change');
      }

      function handleSuccess() {
        reload();
        emit('change');
      }

      return {
        hasPermission,
        registerTable,
        registerQuickDrawer,
        handleQuickInsert,
        handleDelete,
        handleSuccess,
      };
    },
  });
</script>
