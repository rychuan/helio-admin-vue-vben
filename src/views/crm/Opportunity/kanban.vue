<template>
  <div class="p-4">
    <div class="kanban-header">
      <span class="kanban-title">商机看板</span>
      <a-button :loading="loading" @click="reload">刷新</a-button>
    </div>
    <div class="kanban-board">
      <div
        v-for="column in columnsData"
        :key="column.stage"
        class="kanban-column"
        @dragover.prevent
        @drop="handleDrop(column.stage)"
      >
        <div class="kanban-column-header">
          <Tag :color="column.color">{{ column.label }}</Tag>
          <div class="kanban-column-summary">
            <span>{{ getSummary(column.stage).count }} 个商机</span>
            <span>{{ formatAmount(getSummary(column.stage).amount) }}</span>
          </div>
        </div>
        <div class="kanban-column-body">
          <div
            v-for="item in column.list"
            :key="item.id"
            class="kanban-card"
            :draggable="canDrag"
            @dragstart="handleDragStart(item, $event)"
            @dragend="handleDragEnd"
            @click="handleRetrieveDetail(item)"
          >
            <div class="kanban-card-name">{{ item.name }}</div>
            <div class="kanban-card-text">{{ item.customerName }}</div>
            <div class="kanban-card-amount">{{ formatAmount(item.amount) }}</div>
            <div class="kanban-card-footer">
              <span>{{ item.ownerUserName }}</span>
              <span>{{ item.expectedCloseDate }}</span>
            </div>
          </div>
          <div v-if="column.list.length === 0" class="kanban-empty">暂无商机</div>
        </div>
      </div>
    </div>
    <!--  详情侧边抽屉  -->
    <CrmOpportunityDetailDrawer @register="registerDetailDrawer" @success="handleSuccess" />
    <!--  赢单/输单侧边抽屉(拖拽到赢单/输单列时使用)  -->
    <CrmOpportunityStageDrawer @register="registerStageDrawer" @success="handleSuccess" />
  </div>
</template>
<script lang="ts">
  import { defineComponent, ref, computed, onMounted } from 'vue';
  import { Tag } from 'ant-design-vue';
  import { useDrawer } from '/@/components/Drawer';
  import { hasPermission } from '/@/utils/auth';
  import {
    listCrmOpportunityApi,
    listCrmOpportunityStageSummaryApi,
    updateCrmOpportunityStageApi,
  } from '/@/api/crm/CrmOpportunityApi';
  import {
    CrmOpportunityApiResult,
    CrmOpportunityStageSummary,
  } from '/@/api/crm/model/CrmOpportunityModel';
  import { CrmPageResult } from '/@/api/crm/model/crmBaseModel';
  import { OPPORTUNITY_STAGE } from '/@/views/crm/constants/crmOptions';
  import { formatAmount } from '/@/views/crm/constants/crmHelper';
  import CrmOpportunityDetailDrawer from './detail-drawer.vue';
  import CrmOpportunityStageDrawer from './stage-drawer.vue';

  export default defineComponent({
    name: 'CrmOpportunityKanban',
    components: { Tag, CrmOpportunityDetailDrawer, CrmOpportunityStageDrawer },
    setup() {
      // 查看详情
      const [registerDetailDrawer, { openDrawer: openDetailDrawer }] = useDrawer();
      // 赢单/输单
      const [registerStageDrawer, { openDrawer: openStageDrawer }] = useDrawer();

      const loading = ref(false);
      const allList = ref<CrmOpportunityApiResult[]>([]);
      const summary = ref<CrmOpportunityStageSummary[]>([]);
      // 正在拖拽的商机ID
      const draggingId = ref<string>();

      // 无阶段变更权限时禁止拖拽
      const canDrag = hasPermission('CrmOpportunity:stage');

      // 按阶段分组后的看板列
      const columnsData = computed(() =>
        OPPORTUNITY_STAGE.map((stage) => ({
          stage: stage.value,
          label: stage.label,
          color: stage.color,
          list: allList.value.filter((item) => item.stage === stage.value),
        })),
      );

      function getSummary(stage: number) {
        const item = summary.value.find((item) => item.stage === stage);
        return { count: item?.count ?? 0, amount: item?.amount ?? 0 };
      }

      async function reload() {
        loading.value = true;
        try {
          const [listResult, summaryResult] = await Promise.all([
            listCrmOpportunityApi({ pageNum: 1, pageSize: 10000 }),
            listCrmOpportunityStageSummaryApi(),
          ]);
          allList.value =
            (listResult as unknown as CrmPageResult<CrmOpportunityApiResult>).records || [];
          summary.value = summaryResult || [];
        } finally {
          loading.value = false;
        }
      }

      onMounted(reload);

      function handleRetrieveDetail(record: CrmOpportunityApiResult) {
        openDetailDrawer(true, { record });
      }

      function handleDragStart(record: CrmOpportunityApiResult, e: DragEvent) {
        draggingId.value = record.id;
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
        }
      }

      function handleDragEnd() {
        draggingId.value = undefined;
      }

      async function handleDrop(targetStage: number) {
        const id = draggingId.value;
        draggingId.value = undefined;
        if (!id) {
          return;
        }
        const record = allList.value.find((item) => item.id === id);
        if (!record || record.stage === targetStage) {
          return;
        }

        // 拖入赢单/输单列需补充成交金额/输单原因，交给阶段抽屉处理
        if (targetStage === 4 || targetStage === 5) {
          openStageDrawer(true, { record, mode: targetStage === 4 ? 'win' : 'lose' });
          return;
        }

        await updateCrmOpportunityStageApi(id, { stage: targetStage });
        await reload();
      }

      function handleSuccess() {
        reload();
      }

      return {
        registerDetailDrawer,
        registerStageDrawer,
        loading,
        canDrag,
        columnsData,
        getSummary,
        formatAmount,
        reload,
        handleRetrieveDetail,
        handleDragStart,
        handleDragEnd,
        handleDrop,
        handleSuccess,
      };
    },
  });
</script>
<style scoped>
  .kanban-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }

  .kanban-title {
    font-size: 16px;
    font-weight: 600;
  }

  .kanban-board {
    display: flex;
    overflow-x: auto;
    align-items: flex-start;
  }

  .kanban-column {
    flex: 1 0 280px;
    min-width: 280px;
    padding: 12px;
    margin-right: 12px;
    background: #f0f2f5;
    border-radius: 4px;
  }

  .kanban-column-header {
    margin-bottom: 12px;
  }

  .kanban-column-summary {
    display: flex;
    justify-content: space-between;
    margin-top: 4px;
    font-size: 12px;
    color: rgba(0, 0, 0, 0.45);
  }

  .kanban-card {
    padding: 12px;
    margin-bottom: 8px;
    background: #fff;
    border-radius: 4px;
    cursor: grab;
  }

  .kanban-card-name {
    margin-bottom: 4px;
    font-weight: 600;
  }

  .kanban-card-text {
    font-size: 12px;
    color: rgba(0, 0, 0, 0.65);
  }

  .kanban-card-amount {
    margin-top: 4px;
    font-weight: 600;
    color: #fa8c16;
    text-align: right;
  }

  .kanban-card-footer {
    display: flex;
    justify-content: space-between;
    margin-top: 4px;
    font-size: 12px;
    color: rgba(0, 0, 0, 0.45);
  }

  .kanban-empty {
    padding: 8px 0;
    font-size: 12px;
    color: rgba(0, 0, 0, 0.25);
    text-align: center;
  }
</style>
