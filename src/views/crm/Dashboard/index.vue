<template>
  <div class="p-4">
    <Spin :spinning="loading">
      <!--  核心指标  -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card size="small">
          <Statistic title="线索总数" :value="summary.leadCount" suffix="条" />
        </Card>
        <Card size="small">
          <Statistic title="线索转化率" :value="formatPercent(summary.leadConversionRate)" />
        </Card>
        <Card size="small">
          <Statistic title="客户总数" :value="summary.customerCount" />
          <div class="text-gray-500 text-xs mt-1">公海 {{ summary.poolCustomerCount }}</div>
        </Card>
        <Card size="small">
          <Statistic title="进行中商机" :value="summary.opportunityCount" suffix="条" />
          <div class="text-gray-500 text-xs mt-1">
            预计金额 ¥{{ formatAmount(summary.opportunityAmount) }}
          </div>
        </Card>
        <Card size="small">
          <Statistic title="合同金额" :value="formatAmount(summary.contractAmount)" prefix="¥" />
          <div class="text-gray-500 text-xs mt-1">合同数 {{ summary.contractCount }}</div>
        </Card>
        <Card size="small">
          <Statistic title="已回款" :value="formatAmount(summary.receivedAmount)" prefix="¥" />
          <div class="text-gray-500 text-xs mt-1">
            待回款 ¥{{ formatAmount(summary.receivablePendingAmount) }}
          </div>
        </Card>
      </div>

      <!--  商机阶段分布 + 近6个月趋势  -->
      <Row :gutter="16" class="mt-4">
        <Col :xs="24" :lg="12">
          <Card size="small" title="商机阶段分布">
            <div ref="pipelineChartRef" :style="{ height: '360px' }"></div>
          </Card>
        </Col>
        <Col :xs="24" :lg="12">
          <Card size="small" title="近6个月趋势">
            <div ref="trendChartRef" :style="{ height: '360px' }"></div>
          </Card>
        </Col>
      </Row>

      <!--  销售业绩排行  -->
      <Card size="small" title="销售业绩排行(前10)" class="mt-4">
        <Table
          :columns="rankingColumns"
          :data-source="rankingData"
          :pagination="false"
          row-key="userId"
          size="small"
        />
      </Card>
    </Spin>
  </div>
</template>
<script lang="ts">
  import { defineComponent, ref, Ref, onMounted, nextTick } from 'vue';
  import { Card, Col, Row, Spin, Statistic, Table } from 'ant-design-vue';
  import type { ColumnsType } from 'ant-design-vue/lib/table/interface';
  import { useECharts } from '/@/hooks/web/useECharts';
  import { formatAmount, formatPercent } from '/@/views/crm/constants/crmHelper';
  import { OPPORTUNITY_STAGE, getOptionLabel } from '/@/views/crm/constants/crmOptions';
  import {
    getCrmDashboardPipelineApi,
    getCrmDashboardRankingApi,
    getCrmDashboardSummaryApi,
    getCrmDashboardTrendApi,
  } from '/@/api/crm/CrmDashboardApi';
  import type {
    CrmDashboardRankingItem,
    CrmDashboardStageItem,
    CrmDashboardSummary,
    CrmDashboardTrendItem,
  } from '/@/api/crm/model/CrmDashboardModel';

  export default defineComponent({
    name: 'CrmDashboardIndex',
    components: { Card, Col, Row, Spin, Statistic, Table },
    setup() {
      const loading = ref(false);
      const summary = ref<CrmDashboardSummary>({
        leadCount: 0,
        leadConversionRate: 0,
        customerCount: 0,
        poolCustomerCount: 0,
        opportunityCount: 0,
        opportunityAmount: 0,
        opportunityWonAmount: 0,
        contractCount: 0,
        contractAmount: 0,
        receivablePendingAmount: 0,
        receivedAmount: 0,
      });
      const pipelineData = ref<CrmDashboardStageItem[]>([]);
      const trendData = ref<CrmDashboardTrendItem[]>([]);
      const rankingData = ref<CrmDashboardRankingItem[]>([]);

      const pipelineChartRef = ref<HTMLDivElement | null>(null);
      const trendChartRef = ref<HTMLDivElement | null>(null);
      const { setOptions: setPipelineOptions } = useECharts(
        pipelineChartRef as Ref<HTMLDivElement>,
      );
      const { setOptions: setTrendOptions } = useECharts(trendChartRef as Ref<HTMLDivElement>);

      const rankingColumns: ColumnsType<CrmDashboardRankingItem> = [
        {
          title: '排名',
          dataIndex: 'rank',
          width: 80,
          customRender: ({ index }) => index + 1,
        },
        {
          title: '姓名',
          dataIndex: 'userName',
          width: 120,
        },
        {
          title: '合同金额',
          dataIndex: 'contractAmount',
          customRender: ({ text }) => formatAmount(text),
        },
        {
          title: '回款金额',
          dataIndex: 'receivedAmount',
          customRender: ({ text }) => formatAmount(text),
        },
        {
          title: '赢单数量',
          dataIndex: 'opportunityWonCount',
          width: 100,
        },
      ];

      // 商机阶段分布：漏斗图，按阶段顺序自上而下
      function renderPipelineChart() {
        const sorted = [...pipelineData.value].sort((a, b) => a.stage - b.stage);
        setPipelineOptions({
          tooltip: {
            trigger: 'item',
            formatter: (params: any) => {
              const item = sorted[params.dataIndex];
              return `${params.name}<br/>商机数量：${item.count} 个<br/>金额合计：¥${formatAmount(
                item.amount,
              )}`;
            },
          },
          series: [
            {
              type: 'funnel',
              sort: 'none',
              left: '10%',
              width: '80%',
              top: 20,
              bottom: 20,
              gap: 4,
              label: { show: true, position: 'inside', formatter: '{b}：{c}' },
              itemStyle: { borderColor: '#fff', borderWidth: 1 },
              data: sorted.map((item) => ({
                name: getOptionLabel(OPPORTUNITY_STAGE, item.stage),
                value: item.count,
              })),
            },
          ],
        });
      }

      // 近6个月趋势：合同金额/回款金额(柱) + 新增客户数(线)
      function renderTrendChart() {
        setTrendOptions({
          tooltip: {
            trigger: 'axis',
          },
          legend: {
            data: ['合同金额', '回款金额', '新增客户数'],
          },
          grid: { left: '1%', right: '1%', top: '40px', bottom: 0, containLabel: true },
          xAxis: {
            type: 'category',
            data: trendData.value.map((item) => item.month),
          },
          yAxis: [
            {
              type: 'value',
              name: '金额(元)',
            },
            {
              type: 'value',
              name: '客户数',
              minInterval: 1,
            },
          ],
          series: [
            {
              name: '合同金额',
              type: 'bar',
              yAxisIndex: 0,
              data: trendData.value.map((item) => item.contractAmount),
            },
            {
              name: '回款金额',
              type: 'bar',
              yAxisIndex: 0,
              data: trendData.value.map((item) => item.receivedAmount),
            },
            {
              name: '新增客户数',
              type: 'line',
              yAxisIndex: 1,
              smooth: true,
              data: trendData.value.map((item) => item.newCustomerCount),
            },
          ],
        });
      }

      onMounted(async () => {
        try {
          loading.value = true;
          const [summaryResult, pipelineResult, trendResult, rankingResult] = await Promise.all([
            getCrmDashboardSummaryApi(),
            getCrmDashboardPipelineApi(),
            getCrmDashboardTrendApi(),
            getCrmDashboardRankingApi(),
          ]);
          summary.value = summaryResult;
          pipelineData.value = pipelineResult || [];
          trendData.value = trendResult || [];
          rankingData.value = rankingResult || [];
        } finally {
          loading.value = false;
        }

        // 等待 DOM 更新完成后再渲染图表
        await nextTick();
        renderPipelineChart();
        renderTrendChart();
      });

      return {
        loading,
        summary,
        rankingData,
        rankingColumns,
        pipelineChartRef,
        trendChartRef,
        formatAmount,
        formatPercent,
      };
    },
  });
</script>
