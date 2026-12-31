import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import { listSysUserApi } from '/@/api/sys/SysUserApi';
import {
  CRM_SOURCE,
  CUSTOMER_INDUSTRY,
  CUSTOMER_LEVEL,
  CUSTOMER_SCALE,
  CUSTOMER_STATUS,
  getOptionLabel,
  renderOptionTag,
  toOptions,
} from '/@/views/crm/constants/crmOptions';
import { formatAmount } from '/@/views/crm/constants/crmHelper';

/**
 * 客户列表-公共列(私海/公海共用)
 */
const commonColumns: BasicColumn[] = [
  {
    title: '客户名称',
    dataIndex: 'name',
    width: 180,
  },
  {
    title: '行业',
    dataIndex: 'industry',
    width: 100,
    customRender: renderOptionTag(CUSTOMER_INDUSTRY),
  },
  {
    title: '规模',
    dataIndex: 'scale',
    width: 100,
    customRender: renderOptionTag(CUSTOMER_SCALE),
  },
  {
    title: '级别',
    dataIndex: 'level',
    width: 120,
    customRender: renderOptionTag(CUSTOMER_LEVEL),
  },
  {
    title: '来源',
    dataIndex: 'source',
    width: 100,
    customRender: renderOptionTag(CRM_SOURCE),
  },
  {
    title: '地区',
    dataIndex: 'region',
    width: 120,
  },
];

/**
 * 表格列(私海)
 */
export const columns: BasicColumn[] = [
  ...commonColumns,
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
    customRender: renderOptionTag(CUSTOMER_STATUS),
  },
  {
    title: '负责人',
    dataIndex: 'ownerUserName',
    width: 100,
  },
  {
    title: '联系人数',
    dataIndex: 'contactCount',
    width: 90,
  },
  {
    title: '商机数',
    dataIndex: 'opportunityCount',
    width: 90,
  },
  {
    title: '累计合同金额',
    dataIndex: 'contractAmount',
    width: 130,
    customRender: ({ text }) => formatAmount(text),
  },
  {
    title: '最近跟进时间',
    dataIndex: 'lastFollowTime',
    width: 160,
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
 * 表格列(公海)
 */
export const poolColumns: BasicColumn[] = [
  ...commonColumns,
  {
    title: '最近领取时间',
    dataIndex: 'claimTime',
    width: 160,
  },
  {
    title: '最近跟进时间',
    dataIndex: 'lastFollowTime',
    width: 160,
  },
  {
    title: '放入公海时间',
    dataIndex: 'updatedAt',
    width: 160,
  },
];

/**
 * 查询条件-公共项(私海/公海共用)
 */
const commonQueryFormSchema: FormSchema[] = [
  {
    field: 'name',
    label: '客户名称',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'industry',
    label: '行业',
    component: 'Select',
    componentProps: {
      options: toOptions(CUSTOMER_INDUSTRY),
      allowClear: true,
    },
    colProps: { span: 6 },
  },
  {
    field: 'level',
    label: '级别',
    component: 'Select',
    componentProps: {
      options: toOptions(CUSTOMER_LEVEL),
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
 * 查询条件(私海)
 */
export const queryFormSchema: FormSchema[] = [
  ...commonQueryFormSchema,
  {
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: toOptions(CUSTOMER_STATUS),
      allowClear: true,
    },
    colProps: { span: 6 },
  },
  {
    field: 'ownerUserId',
    label: '负责人',
    component: 'ApiSelect',
    componentProps: {
      api: listSysUserApi,
      params: { pageNum: 1, pageSize: 10000 },
      labelField: 'nickname',
      valueField: 'id',
      resultField: 'records',
      showSearch: true,
      optionFilterProp: 'label',
      allowClear: true,
    },
    colProps: { span: 6 },
  },
];

/**
 * 查询条件(公海)
 */
export const poolQueryFormSchema: FormSchema[] = [...commonQueryFormSchema];

/**
 * 查看详情表单
 */
export const retrieveDetailFormSchema: DescItem[] = [
  {
    field: 'name',
    label: '客户名称',
  },
  {
    field: 'status',
    label: '状态',
    render: (val) => getOptionLabel(CUSTOMER_STATUS, val),
  },
  {
    field: 'level',
    label: '级别',
    render: (val) => getOptionLabel(CUSTOMER_LEVEL, val),
  },
  {
    field: 'industry',
    label: '行业',
    render: (val) => getOptionLabel(CUSTOMER_INDUSTRY, val),
  },
  {
    field: 'scale',
    label: '规模',
    render: (val) => getOptionLabel(CUSTOMER_SCALE, val),
  },
  {
    field: 'source',
    label: '来源',
    render: (val) => getOptionLabel(CRM_SOURCE, val),
  },
  {
    field: 'region',
    label: '地区',
  },
  {
    field: 'address',
    label: '详细地址',
  },
  {
    field: 'website',
    label: '网站',
  },
  {
    field: 'phoneNo',
    label: '电话',
  },
  {
    field: 'email',
    label: '邮箱',
  },
  {
    field: 'ownerUserName',
    label: '负责人',
  },
  {
    field: 'inPool',
    label: '所属',
    render: (val) => (val ? '公海' : '私海'),
  },
  {
    field: 'contactCount',
    label: '联系人数量',
  },
  {
    field: 'opportunityCount',
    label: '商机数量',
  },
  {
    field: 'contractAmount',
    label: '累计合同金额',
    render: (val) => formatAmount(val),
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
    label: '客户名称',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'level',
    label: '客户级别',
    component: 'Select',
    defaultValue: 2,
    componentProps: {
      options: toOptions(CUSTOMER_LEVEL),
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
    field: 'scale',
    label: '规模',
    component: 'Select',
    defaultValue: 0,
    componentProps: {
      options: toOptions(CUSTOMER_SCALE),
    },
  },
  {
    field: 'source',
    label: '来源',
    component: 'Select',
    defaultValue: 5,
    componentProps: {
      options: toOptions(CRM_SOURCE),
    },
  },
  {
    field: 'region',
    label: '地区',
    component: 'Input',
    componentProps: {
      placeholder: '如：上海市/浦东新区',
    },
  },
  {
    field: 'address',
    label: '详细地址',
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'website',
    label: '网站',
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'phoneNo',
    label: '电话',
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'email',
    label: '邮箱',
    component: 'Input',
    componentProps: {},
    rules: [{ required: false }, { type: 'email', message: '邮箱格式不正确' }],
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
