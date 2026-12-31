import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import { listCrmContractApi } from '/@/api/crm/CrmContractApi';
import {
  RECEIVABLE_METHOD,
  RECEIVABLE_STATUS,
  getOptionLabel,
  renderOptionTag,
  toOptions,
} from '/@/views/crm/constants/crmOptions';
import { formatAmount } from '/@/views/crm/constants/crmHelper';

/**
 * 表格列
 */
export const columns: BasicColumn[] = [
  {
    title: '合同名称',
    dataIndex: 'contractName',
    width: 180,
  },
  {
    title: '客户名称',
    dataIndex: 'customerName',
    width: 160,
  },
  {
    title: '计划回款金额',
    dataIndex: 'amount',
    width: 130,
    customRender: ({ text }) => formatAmount(text),
  },
  {
    title: '计划回款日期',
    dataIndex: 'plannedDate',
    width: 120,
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
    customRender: renderOptionTag(RECEIVABLE_STATUS),
  },
  {
    title: '实际回款金额',
    dataIndex: 'actualAmount',
    width: 130,
    customRender: ({ text }) => formatAmount(text),
  },
  {
    title: '实际回款日期',
    dataIndex: 'actualDate',
    width: 120,
  },
  {
    title: '回款方式',
    dataIndex: 'paymentMethod',
    width: 100,
    customRender: renderOptionTag(RECEIVABLE_METHOD),
  },
  {
    title: '备注',
    dataIndex: 'remark',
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
    field: 'contractId',
    label: '合同',
    component: 'ApiSelect',
    componentProps: {
      api: listCrmContractApi,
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
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: toOptions(RECEIVABLE_STATUS),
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
    field: 'contractName',
    label: '合同名称',
  },
  {
    field: 'customerName',
    label: '客户名称',
  },
  {
    field: 'amount',
    label: '计划回款金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'plannedDate',
    label: '计划回款日期',
  },
  {
    field: 'status',
    label: '状态',
    render: (val) => getOptionLabel(RECEIVABLE_STATUS, val),
  },
  {
    field: 'actualAmount',
    label: '实际回款金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'actualDate',
    label: '实际回款日期',
  },
  {
    field: 'paymentMethod',
    label: '回款方式',
    render: (val) => getOptionLabel(RECEIVABLE_METHOD, val),
  },
  {
    field: 'remark',
    label: '备注',
    span: 2,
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
    field: 'contractId',
    label: '合同',
    required: true,
    component: 'ApiSelect',
    componentProps: {
      api: listCrmContractApi,
      params: { pageNum: 1, pageSize: 10000 },
      labelField: 'name',
      valueField: 'id',
      resultField: 'records',
      showSearch: true,
      optionFilterProp: 'label',
    },
  },
  {
    field: 'amount',
    label: '计划回款金额',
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
    field: 'plannedDate',
    label: '计划回款日期',
    required: true,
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
      rows: 3,
    },
  },
];

/**
 * 确认回款表单
 */
export const confirmFormSchema: FormSchema[] = [
  {
    field: 'actualAmount',
    label: '实际回款金额',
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
    field: 'actualDate',
    label: '实际回款日期',
    required: true,
    component: 'DatePicker',
    componentProps: {
      valueFormat: 'YYYY-MM-DD',
      style: { width: '100%' },
    },
  },
  {
    field: 'paymentMethod',
    label: '回款方式',
    required: true,
    component: 'Select',
    defaultValue: 0,
    componentProps: {
      options: toOptions(RECEIVABLE_METHOD),
    },
  },
  {
    field: 'remark',
    label: '备注',
    component: 'InputTextArea',
    componentProps: {
      rows: 3,
    },
  },
];

/**
 * 确认回款抽屉内的回款概览(只读)
 */
export const confirmDescSchema: DescItem[] = [
  {
    field: 'contractName',
    label: '合同名称',
  },
  {
    field: 'customerName',
    label: '客户名称',
  },
  {
    field: 'amount',
    label: '计划回款金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'plannedDate',
    label: '计划回款日期',
  },
];
