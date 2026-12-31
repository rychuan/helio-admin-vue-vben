import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import type { ColumnType } from 'ant-design-vue/lib/table/interface';
import { listCrmCustomerApi } from '/@/api/crm/CrmCustomerApi';
import { listCrmContactApi } from '/@/api/crm/CrmContactApi';
import {
  OPPORTUNITY_STAGE,
  getOptionLabel,
  renderOptionTag,
  toOptions,
} from '/@/views/crm/constants/crmOptions';
import { formatAmount, formatPercent } from '/@/views/crm/constants/crmHelper';

/**
 * 表格列
 */
export const columns: BasicColumn[] = [
  {
    title: '商机名称',
    dataIndex: 'name',
    width: 180,
  },
  {
    title: '客户名称',
    dataIndex: 'customerName',
    width: 160,
  },
  {
    title: '联系人',
    dataIndex: 'contactName',
    width: 100,
  },
  {
    title: '预计金额',
    dataIndex: 'amount',
    width: 130,
    customRender: ({ text }) => formatAmount(text),
  },
  {
    title: '阶段',
    dataIndex: 'stage',
    width: 100,
    customRender: renderOptionTag(OPPORTUNITY_STAGE),
  },
  {
    title: '赢单概率',
    dataIndex: 'probability',
    width: 90,
    customRender: ({ text }) => formatPercent(text),
  },
  {
    title: '负责人',
    dataIndex: 'ownerUserName',
    width: 100,
  },
  {
    title: '预计成交日期',
    dataIndex: 'expectedCloseDate',
    width: 130,
  },
  {
    title: '最近跟进时间',
    dataIndex: 'lastFollowTime',
    width: 160,
  },
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    width: 160,
  },
];

/**
 * 查询条件
 */
export const queryFormSchema: FormSchema[] = [
  {
    field: 'name',
    label: '商机名称',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'customerId',
    label: '客户',
    component: 'ApiSelect',
    componentProps: {
      api: listCrmCustomerApi,
      params: { pageNum: 1, pageSize: 10000 },
      labelField: 'name',
      valueField: 'id',
      resultField: 'records',
      showSearch: true,
      optionFilterProp: 'label',
      allowClear: true,
    },
    colProps: { span: 6 },
  },
  {
    field: 'stage',
    label: '阶段',
    component: 'Select',
    componentProps: {
      options: toOptions(OPPORTUNITY_STAGE),
      allowClear: true,
    },
    colProps: { span: 6 },
  },
];

/**
 * 查看详情表单
 */
export const retrieveDetailFormSchema: DescItem[] = [
  {
    field: 'name',
    label: '商机名称',
  },
  {
    field: 'customerName',
    label: '客户名称',
  },
  {
    field: 'contactName',
    label: '联系人',
  },
  {
    field: 'amount',
    label: '预计金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'stage',
    label: '阶段',
    render: (val) => getOptionLabel(OPPORTUNITY_STAGE, val),
  },
  {
    field: 'probability',
    label: '赢单概率',
    render: (val) => formatPercent(val),
  },
  {
    field: 'expectedCloseDate',
    label: '预计成交日期',
  },
  {
    field: 'actualAmount',
    label: '实际成交金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'loseReason',
    label: '输单原因',
  },
  {
    field: 'ownerUserName',
    label: '负责人',
  },
  {
    field: 'lastFollowTime',
    label: '最近跟进时间',
  },
  {
    field: 'remark',
    label: '备注',
  },
  {
    field: 'createdAt',
    label: '创建时间',
  },
  {
    field: 'updatedAt',
    label: '更新时间',
  },
];

/**
 * 新增/编辑表单
 */
export const insertOrUpdateFormSchema: FormSchema[] = [
  {
    field: 'id',
    label: '主键ID(只是为了带过来)',
    component: 'Render',
    show: false,
  },
  {
    field: 'name',
    label: '商机名称',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'customerId',
    label: '客户',
    required: true,
    component: 'ApiSelect',
    componentProps: {
      api: listCrmCustomerApi,
      params: { pageNum: 1, pageSize: 10000 },
      labelField: 'name',
      valueField: 'id',
      resultField: 'records',
      showSearch: true,
      optionFilterProp: 'label',
    },
  },
  {
    field: 'contactId',
    label: '联系人',
    component: 'ApiSelect',
    // Helio: 联系人下拉随所选客户联动
    componentProps: ({ formModel }) => ({
      api: listCrmContactApi,
      params: { pageNum: 1, pageSize: 10000, customerId: formModel.customerId },
      labelField: 'name',
      valueField: 'id',
      resultField: 'records',
      showSearch: true,
      optionFilterProp: 'label',
    }),
  },
  {
    field: 'amount',
    label: '预计金额',
    required: true,
    component: 'InputNumber',
    componentProps: {
      min: 0,
      precision: 2,
      prefix: '¥',
      style: { width: '100%' },
    },
  },
  {
    field: 'stage',
    label: '阶段',
    component: 'RadioButtonGroup',
    defaultValue: 0,
    componentProps: {
      options: toOptions(OPPORTUNITY_STAGE),
    },
  },
  {
    field: 'expectedCloseDate',
    label: '预计成交日期',
    component: 'DatePicker',
    componentProps: {
      valueFormat: 'YYYY-MM-DD',
      style: { width: '100%' },
    },
  },
  {
    field: 'remark',
    label: '备注',
    component: 'InputTextArea',
    componentProps: {
      rows: 4,
    },
  },
  {
    field: 'products',
    label: '关联产品',
    component: 'Input',
    // Helio: 产品明细不在表单组件内渲染，由 update-drawer.vue 的 #products 插槽渲染
    slot: 'products',
    colProps: { span: 24 },
  },
];

/**
 * 编辑抽屉内「关联产品」可编辑表格列
 * 产品/数量/单价/折扣/操作 由 update-drawer.vue 的 bodyCell 插槽渲染输入控件
 */
export const productTableColumns: ColumnType[] = [
  {
    title: '产品',
    dataIndex: 'productId',
    width: 180,
  },
  {
    title: '数量',
    dataIndex: 'quantity',
    width: 100,
  },
  {
    title: '单价',
    dataIndex: 'unitPrice',
    width: 130,
  },
  {
    title: '折扣(%)',
    dataIndex: 'discount',
    width: 120,
  },
  {
    title: '小计',
    dataIndex: 'subtotal',
    width: 120,
    align: 'right',
    customRender: ({ record }) =>
      formatAmount(
        (Number(record.quantity) || 0) *
          (Number(record.unitPrice) || 0) *
          (1 - (Number(record.discount) || 0) / 100),
      ),
  },
  {
    title: '操作',
    dataIndex: 'action',
    width: 70,
    align: 'center',
  },
];
