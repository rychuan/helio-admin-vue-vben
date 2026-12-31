import { h } from 'vue';
import { Tag } from 'ant-design-vue';
import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import { listCrmCustomerApi } from '/@/api/crm/CrmCustomerApi';
import {
  CRM_GENDER,
  getOptionLabel,
  renderOptionTag,
  toOptions,
} from '/@/views/crm/constants/crmOptions';

/**
 * 表格列
 */
export const columns: BasicColumn[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    width: 100,
  },
  {
    title: '性别',
    dataIndex: 'gender',
    width: 70,
    customRender: renderOptionTag(CRM_GENDER),
  },
  {
    title: '职务',
    dataIndex: 'position',
    width: 100,
  },
  {
    title: '部门',
    dataIndex: 'department',
    width: 100,
  },
  {
    title: '手机',
    dataIndex: 'phoneNo',
    width: 120,
  },
  {
    title: '座机',
    dataIndex: 'telephone',
    width: 120,
  },
  {
    title: '邮箱',
    dataIndex: 'email',
    width: 160,
  },
  {
    title: '微信',
    dataIndex: 'wechat',
    width: 100,
  },
  {
    title: '所属客户',
    dataIndex: 'customerName',
    width: 160,
  },
  {
    title: '主联系人',
    dataIndex: 'isPrimary',
    width: 90,
    customRender: ({ text }) =>
      text ? h(Tag, { color: 'green' }, () => '是') : h(Tag, { color: 'default' }, () => '否'),
  },
  {
    title: '备注',
    dataIndex: 'remark',
    ellipsis: true,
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
    label: '姓名',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'phoneNo',
    label: '手机',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'customerId',
    label: '所属客户',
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
    field: 'isPrimary',
    label: '主联系人',
    component: 'Select',
    componentProps: {
      options: [
        { label: '是', value: true },
        { label: '否', value: false },
      ],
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
    label: '姓名',
  },
  {
    field: 'gender',
    label: '性别',
    render: (val) => getOptionLabel(CRM_GENDER, val),
  },
  {
    field: 'position',
    label: '职务',
  },
  {
    field: 'department',
    label: '部门',
  },
  {
    field: 'phoneNo',
    label: '手机',
  },
  {
    field: 'telephone',
    label: '座机',
  },
  {
    field: 'email',
    label: '邮箱',
  },
  {
    field: 'wechat',
    label: '微信',
  },
  {
    field: 'customerName',
    label: '所属客户',
  },
  {
    field: 'isPrimary',
    label: '主联系人',
    render: (val) => (val ? '是' : '否'),
  },
  {
    field: 'birthday',
    label: '生日',
  },
  {
    field: 'address',
    label: '地址',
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
    field: 'customerId',
    label: '所属客户',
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
    field: 'name',
    label: '姓名',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'gender',
    label: '性别',
    component: 'RadioButtonGroup',
    defaultValue: 0,
    componentProps: {
      options: toOptions(CRM_GENDER),
    },
  },
  {
    field: 'position',
    label: '职务',
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'department',
    label: '部门',
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'phoneNo',
    label: '手机',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'telephone',
    label: '座机',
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
    field: 'wechat',
    label: '微信',
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'isPrimary',
    label: '主联系人',
    component: 'Switch',
    componentProps: {
      checkedChildren: '是',
      unCheckedChildren: '否',
    },
  },
  {
    field: 'birthday',
    label: '生日',
    component: 'DatePicker',
    componentProps: {
      valueFormat: 'YYYY-MM-DD',
      style: { width: '100%' },
    },
  },
  {
    field: 'address',
    label: '地址',
    component: 'Input',
    componentProps: {},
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
