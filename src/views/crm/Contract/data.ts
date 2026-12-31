import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import { listCrmCustomerApi } from '/@/api/crm/CrmCustomerApi';
import { listCrmOpportunityApi } from '/@/api/crm/CrmOpportunityApi';
import {
  CONTRACT_STATUS,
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
    dataIndex: 'name',
    width: 180,
  },
  {
    title: '合同编号',
    dataIndex: 'contractNo',
    width: 140,
  },
  {
    title: '客户名称',
    dataIndex: 'customerName',
    width: 160,
  },
  {
    title: '关联商机',
    dataIndex: 'opportunityName',
    width: 160,
  },
  {
    title: '合同金额',
    dataIndex: 'amount',
    width: 130,
    customRender: ({ text }) => formatAmount(text),
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
    customRender: renderOptionTag(CONTRACT_STATUS),
  },
  {
    title: '负责人',
    dataIndex: 'ownerUserName',
    width: 100,
  },
  {
    title: '签约日期',
    dataIndex: 'signDate',
    width: 120,
  },
  {
    title: '生效日期',
    dataIndex: 'effectiveDate',
    width: 120,
  },
  {
    title: '到期日期',
    dataIndex: 'expiryDate',
    width: 120,
  },
  {
    title: '已回款金额',
    dataIndex: 'receivedAmount',
    width: 130,
    customRender: ({ text }) => formatAmount(text),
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
    label: '合同名称',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'contractNo',
    label: '合同编号',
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
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: toOptions(CONTRACT_STATUS),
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
    label: '合同名称',
  },
  {
    field: 'contractNo',
    label: '合同编号',
  },
  {
    field: 'status',
    label: '状态',
    render: (val) => getOptionLabel(CONTRACT_STATUS, val),
  },
  {
    field: 'customerName',
    label: '客户名称',
  },
  {
    field: 'opportunityName',
    label: '关联商机',
  },
  {
    field: 'amount',
    label: '合同金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'signDate',
    label: '签约日期',
  },
  {
    field: 'effectiveDate',
    label: '生效日期',
  },
  {
    field: 'expiryDate',
    label: '到期日期',
  },
  {
    field: 'paymentTerms',
    label: '付款条款',
    span: 2,
  },
  {
    field: 'receivedAmount',
    label: '已回款金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'ownerUserName',
    label: '负责人',
  },
  {
    field: 'auditOpinion',
    label: '审核意见',
    span: 2,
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
 * 新增/编辑表单(状态由提交审核/审核/终止等操作维护，不在此维护)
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
    label: '合同名称',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'contractNo',
    label: '合同编号',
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
    field: 'opportunityId',
    label: '关联商机',
    component: 'ApiSelect',
    // Helio: 商机下拉随所选客户联动
    componentProps: ({ formModel }) => ({
      api: listCrmOpportunityApi,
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
    label: '合同金额',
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
    field: 'signDate',
    label: '签约日期',
    component: 'DatePicker',
    componentProps: {
      valueFormat: 'YYYY-MM-DD',
      style: { width: '100%' },
    },
  },
  {
    field: 'effectiveDate',
    label: '生效日期',
    component: 'DatePicker',
    componentProps: {
      valueFormat: 'YYYY-MM-DD',
      style: { width: '100%' },
    },
  },
  {
    field: 'expiryDate',
    label: '到期日期',
    component: 'DatePicker',
    componentProps: {
      valueFormat: 'YYYY-MM-DD',
      style: { width: '100%' },
    },
  },
  {
    field: 'paymentTerms',
    label: '付款条款',
    component: 'InputTextArea',
    componentProps: {
      rows: 3,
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
 * 审核表单
 */
export const auditFormSchema: FormSchema[] = [
  {
    field: 'approved',
    label: '审核结果',
    required: true,
    component: 'RadioButtonGroup',
    componentProps: {
      options: [
        { label: '通过', value: true },
        { label: '驳回', value: false },
      ],
    },
  },
  {
    field: 'opinion',
    label: '审核意见',
    component: 'InputTextArea',
    componentProps: {
      rows: 4,
    },
  },
];

/**
 * 审核抽屉内的合同概览(只读)
 */
export const auditDescSchema: DescItem[] = [
  {
    field: 'name',
    label: '合同名称',
  },
  {
    field: 'contractNo',
    label: '合同编号',
  },
  {
    field: 'customerName',
    label: '客户名称',
  },
  {
    field: 'amount',
    label: '合同金额',
    render: (val) => formatAmount(val),
  },
  {
    field: 'signDate',
    label: '签约日期',
  },
  {
    field: 'paymentTerms',
    label: '付款条款',
    span: 2,
  },
];
