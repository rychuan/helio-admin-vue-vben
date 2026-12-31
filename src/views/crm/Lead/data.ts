import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import { listCrmCustomerApi } from '/@/api/crm/CrmCustomerApi';
import {
  CRM_SOURCE,
  CUSTOMER_INDUSTRY,
  LEAD_STATUS,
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
    title: '线索名称',
    dataIndex: 'name',
    width: 160,
  },
  {
    title: '公司名称',
    dataIndex: 'companyName',
    width: 160,
  },
  {
    title: '联系人',
    dataIndex: 'contactName',
    width: 100,
  },
  {
    title: '手机号',
    dataIndex: 'phoneNo',
    width: 120,
  },
  {
    title: '来源',
    dataIndex: 'source',
    width: 100,
    customRender: renderOptionTag(CRM_SOURCE),
  },
  {
    title: '行业',
    dataIndex: 'industry',
    width: 100,
    customRender: renderOptionTag(CUSTOMER_INDUSTRY),
  },
  {
    title: '预算',
    dataIndex: 'budget',
    width: 110,
    customRender: ({ text }) => formatAmount(text),
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
    customRender: renderOptionTag(LEAD_STATUS),
  },
  {
    title: '负责人',
    dataIndex: 'ownerUserName',
    width: 100,
  },
  {
    title: '下次跟进时间',
    dataIndex: 'nextFollowTime',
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
    label: '线索名称',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'companyName',
    label: '公司名称',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: toOptions(LEAD_STATUS),
      allowClear: true,
    },
    colProps: { span: 6 },
  },
  {
    field: 'source',
    label: '来源',
    component: 'Select',
    componentProps: {
      options: toOptions(CRM_SOURCE),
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
    label: '线索名称',
  },
  {
    field: 'status',
    label: '状态',
    render: (val) => getOptionLabel(LEAD_STATUS, val),
  },
  {
    field: 'companyName',
    label: '公司名称',
  },
  {
    field: 'contactName',
    label: '联系人',
  },
  {
    field: 'phoneNo',
    label: '手机号',
  },
  {
    field: 'email',
    label: '邮箱',
  },
  {
    field: 'source',
    label: '来源',
    render: (val) => getOptionLabel(CRM_SOURCE, val),
  },
  {
    field: 'industry',
    label: '行业',
    render: (val) => getOptionLabel(CUSTOMER_INDUSTRY, val),
  },
  {
    field: 'budget',
    label: '预算',
    render: (val) => formatAmount(val),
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
    field: 'nextFollowTime',
    label: '下次跟进时间',
  },
  {
    field: 'convertedCustomerId',
    label: '转化后客户ID',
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
    label: '线索名称',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'companyName',
    label: '公司名称',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'contactName',
    label: '联系人',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'phoneNo',
    label: '手机号',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'email',
    label: '邮箱',
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'source',
    label: '来源',
    component: 'Select',
    defaultValue: 0,
    componentProps: {
      options: toOptions(CRM_SOURCE),
    },
  },
  {
    field: 'industry',
    label: '行业',
    component: 'Select',
    defaultValue: 8,
    componentProps: {
      options: toOptions(CUSTOMER_INDUSTRY),
    },
  },
  {
    field: 'budget',
    label: '预算',
    component: 'InputNumber',
    componentProps: {
      min: 0,
      precision: 2,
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
];

/**
 * 转化表单
 */
export const convertFormSchema: FormSchema[] = [
  {
    field: 'createCustomer',
    label: '新建客户',
    component: 'Switch',
    defaultValue: true,
    componentProps: {
      checkedChildren: '是',
      unCheckedChildren: '否',
    },
  },
  {
    field: 'customerId',
    label: '合并到已有客户',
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
    // Helio: 仅在不新建客户时显示
    ifShow: ({ values }) => !values.createCustomer,
  },
  {
    field: 'createOpportunity',
    label: '同时创建商机',
    component: 'Switch',
    defaultValue: true,
    componentProps: {
      checkedChildren: '是',
      unCheckedChildren: '否',
    },
  },
  {
    field: 'opportunityName',
    label: '商机名称',
    required: true,
    component: 'Input',
    componentProps: {},
    ifShow: ({ values }) => values.createOpportunity,
  },
  {
    field: 'opportunityAmount',
    label: '预计金额',
    component: 'InputNumber',
    componentProps: {
      min: 0,
      precision: 2,
      style: { width: '100%' },
      addonBefore: '¥',
    },
    ifShow: ({ values }) => values.createOpportunity,
  },
];
