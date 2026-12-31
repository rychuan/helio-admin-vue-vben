import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import {
  PRODUCT_STATUS,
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
    title: '产品名称',
    dataIndex: 'name',
    width: 160,
  },
  {
    title: '产品编码',
    dataIndex: 'code',
    width: 120,
  },
  {
    title: '产品分类',
    dataIndex: 'category',
    width: 100,
  },
  {
    title: '单位',
    dataIndex: 'unit',
    width: 80,
  },
  {
    title: '标准售价',
    dataIndex: 'price',
    width: 120,
    customRender: ({ text }) => formatAmount(text),
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 80,
    customRender: renderOptionTag(PRODUCT_STATUS),
  },
  {
    title: '产品描述',
    dataIndex: 'description',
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
    label: '产品名称',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'code',
    label: '产品编码',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'category',
    label: '产品分类',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
  {
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: toOptions(PRODUCT_STATUS),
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
    label: '产品名称',
  },
  {
    field: 'code',
    label: '产品编码',
  },
  {
    field: 'category',
    label: '产品分类',
  },
  {
    field: 'unit',
    label: '单位',
  },
  {
    field: 'price',
    label: '标准售价',
    render: (val) => formatAmount(val),
  },
  {
    field: 'status',
    label: '状态',
    render: (val) => getOptionLabel(PRODUCT_STATUS, val),
  },
  {
    field: 'description',
    label: '产品描述',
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
    label: '产品名称',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'code',
    label: '产品编码',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'category',
    label: '产品分类',
    required: true,
    component: 'Input',
    componentProps: {},
  },
  {
    field: 'unit',
    label: '单位',
    required: true,
    component: 'Input',
    defaultValue: '个',
    componentProps: {},
  },
  {
    field: 'price',
    label: '标准售价',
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
    field: 'description',
    label: '产品描述',
    component: 'InputTextArea',
    componentProps: {
      rows: 4,
    },
  },
];
