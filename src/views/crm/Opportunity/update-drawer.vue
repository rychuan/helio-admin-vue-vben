<template>
  <BasicDrawer
    v-bind="$attrs"
    @register="registerDrawer"
    showFooter
    :title="getTitle"
    width="60%"
    @ok="handleSubmit"
  >
    <BasicForm @register="registerForm">
      <!--  关联产品明细(可编辑)  -->
      <template #products>
        <Table
          :columns="productTableColumns"
          :data-source="productRows"
          :pagination="false"
          size="small"
          bordered
          row-key="rowKey"
        >
          <template #bodyCell="{ column, record, index }">
            <template v-if="column.dataIndex === 'productId'">
              <Select
                v-model:value="record.productId"
                :options="productOptions"
                show-search
                option-filter-prop="label"
                placeholder="请选择产品"
                style="width: 100%"
              />
            </template>
            <template v-else-if="column.dataIndex === 'quantity'">
              <InputNumber
                v-model:value="record.quantity"
                :min="1"
                :precision="0"
                style="width: 100%"
              />
            </template>
            <template v-else-if="column.dataIndex === 'unitPrice'">
              <InputNumber
                v-model:value="record.unitPrice"
                :min="0"
                :precision="2"
                prefix="¥"
                style="width: 100%"
              />
            </template>
            <template v-else-if="column.dataIndex === 'discount'">
              <InputNumber
                v-model:value="record.discount"
                :min="0"
                :max="100"
                addon-after="%"
                style="width: 100%"
              />
            </template>
            <template v-else-if="column.dataIndex === 'action'">
              <a-button type="link" danger size="small" @click="handleRemoveProduct(index)">
                删除
              </a-button>
            </template>
          </template>
        </Table>
        <a-button type="dashed" block style="margin-top: 8px" @click="handleAddProduct">
          添加产品
        </a-button>
      </template>
    </BasicForm>
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref, computed, unref } from 'vue';
  import { InputNumber, Select, Table } from 'ant-design-vue';
  import { BasicForm, useForm } from '/@/components/Form/index';
  import { BasicDrawer, useDrawerInner } from '/@/components/Drawer';
  import { insertOrUpdateFormSchema, productTableColumns } from '/@/views/crm/Opportunity/data';
  import {
    createCrmOpportunityApi,
    retrieveCrmOpportunityApi,
    updateCrmOpportunityApi,
  } from '/@/api/crm/CrmOpportunityApi';
  import { listAllCrmProductApi } from '/@/api/crm/CrmProductApi';
  import { CrmOpportunityProductForm } from '/@/api/crm/model/CrmOpportunityModel';
  import { OPPORTUNITY_STAGE, toOptions } from '/@/views/crm/constants/crmOptions';

  /**
   * 关联产品行(比接口多一个前端生成的行标识 rowKey，提交时剔除)
   */
  interface ProductRow {
    rowKey: number;
    productId?: string;
    quantity: number;
    unitPrice: number;
    discount: number;
  }

  export default defineComponent({
    name: 'CrmOpportunityUpdateDrawer',
    components: { BasicDrawer, BasicForm, Table, Select, InputNumber },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const isUpdateView = ref(true);
      let recordId: string;
      let rowKeySeed = 0;

      const productRows = ref<ProductRow[]>([]);
      const productOptions = ref<{ label: string; value: string }[]>([]);

      const [registerForm, { resetFields, setFieldsValue, updateSchema, validate }] = useForm({
        labelCol: { span: 4 },
        wrapperCol: { span: 20 },
        baseColProps: { span: 24 },
        schemas: insertOrUpdateFormSchema,
        showActionButtonGroup: false,
      });

      const [registerDrawer, { setDrawerProps, closeDrawer }] = useDrawerInner(async (data) => {
        resetFields();
        setDrawerProps({ confirmLoading: false });
        isUpdateView.value = !!data?.isUpdateView;

        // 编辑时以详情接口为准(列表接口不一定返回关联产品明细，避免编辑后把产品清空)
        let source: Recordable = data.record || {};
        if (unref(isUpdateView) && source.id) {
          source = (await retrieveCrmOpportunityApi(source.id)) as unknown as Recordable;
        }

        // 新增时也可能带有上下文(如从客户详情打开时预填客户)
        setFieldsValue({
          ...source,
        });

        // 主键ID
        recordId = source.id || null;

        // 回填关联产品
        productRows.value = (source.products || []).map((item) => ({
          rowKey: ++rowKeySeed,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
        }));

        // 赢单/输单的商机不允许再修改阶段
        const stage = source.stage;
        const stageLocked = unref(isUpdateView) && (stage === 4 || stage === 5);
        updateSchema({
          field: 'stage',
          componentProps: {
            options: toOptions(OPPORTUNITY_STAGE),
            disabled: stageLocked,
          },
        });

        // 产品下拉数据
        const productList = await listAllCrmProductApi();
        productOptions.value = productList.map((item) => ({ label: item.name, value: item.id }));
      });

      const getTitle = computed(() => (!unref(isUpdateView) ? '新增商机' : '编辑商机'));

      function handleAddProduct() {
        productRows.value.push({
          rowKey: ++rowKeySeed,
          productId: undefined,
          quantity: 1,
          unitPrice: 0,
          discount: 0,
        });
      }

      function handleRemoveProduct(index: number) {
        productRows.value.splice(index, 1);
      }

      async function handleSubmit() {
        try {
          const values = await validate();
          setDrawerProps({ confirmLoading: true });

          // 未选择产品的行不提交
          const products: CrmOpportunityProductForm[] = productRows.value
            .filter((row): row is ProductRow & { productId: string } => !!row.productId)
            .map(({ productId, quantity, unitPrice, discount }) => ({
              productId,
              quantity,
              unitPrice,
              discount,
            }));

          if (recordId) {
            await updateCrmOpportunityApi(recordId, { ...values, products });
          } else {
            await createCrmOpportunityApi({ ...values, products });
          }

          closeDrawer();
          emit('success');
        } finally {
          setDrawerProps({ confirmLoading: false });
        }
      }

      return {
        registerDrawer,
        registerForm,
        getTitle,
        productTableColumns,
        productRows,
        productOptions,
        handleAddProduct,
        handleRemoveProduct,
        handleSubmit,
      };
    },
  });
</script>
