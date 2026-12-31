<template>
  <BasicDrawer v-bind="$attrs" @register="registerDrawer" title="商机详情" width="60%">
    <Description
      size="large"
      title=""
      :bordered="true"
      :column="2"
      :data="record"
      :schema="retrieveDetailFormSchema"
    />
    <Divider orientation="left">关联产品</Divider>
    <Table
      :columns="productColumns"
      :data-source="record.products || []"
      :pagination="false"
      size="small"
      bordered
      row-key="id"
    />
    <Divider orientation="left">跟进记录</Divider>
    <FollowUpList
      v-if="record.id"
      :targetType="'opportunity'"
      :targetId="record.id"
      @change="emitSuccess"
    />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref } from 'vue';
  import type { ColumnType } from 'ant-design-vue/lib/table/interface';
  import { Divider, Table } from 'ant-design-vue';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { Description } from '/@/components/Description';
  import { retrieveDetailFormSchema } from './data';
  import { retrieveCrmOpportunityApi } from '/@/api/crm/CrmOpportunityApi';
  import { formatAmount, formatPercent } from '/@/views/crm/constants/crmHelper';
  import FollowUpList from '/@/views/crm/components/FollowUpList.vue';

  // 关联产品(只读)
  const productColumns: ColumnType[] = [
    {
      title: '产品名称',
      dataIndex: 'productName',
    },
    {
      title: '单位',
      dataIndex: 'unit',
      width: 80,
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      width: 80,
    },
    {
      title: '单价',
      dataIndex: 'unitPrice',
      width: 120,
      customRender: ({ text }) => formatAmount(text),
    },
    {
      title: '折扣',
      dataIndex: 'discount',
      width: 80,
      customRender: ({ text }) => formatPercent(text),
    },
    {
      title: '小计',
      dataIndex: 'subtotal',
      width: 120,
      align: 'right',
      customRender: ({ text }) => formatAmount(text),
    },
  ];

  export default defineComponent({
    name: 'CrmOpportunityDetailDrawer',
    components: { BasicDrawer, Description, FollowUpList, Divider, Table },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const record = ref<Recordable>({});

      const [registerDrawer] = useDrawerInner(async (data) => {
        record.value = await retrieveCrmOpportunityApi(data.record.id);
      });

      function emitSuccess() {
        emit('success');
      }

      return {
        registerDrawer,
        record,
        retrieveDetailFormSchema,
        productColumns,
        emitSuccess,
      };
    },
  });
</script>
