import { BasicColumn, FormSchema } from '/@/components/Table';
import { DescItem } from '/@/components/Description';
import { CrmFollowUpTargetType } from '/@/api/crm/model/CrmFollowUpModel';
import { listCrmLeadApi } from '/@/api/crm/CrmLeadApi';
import { listCrmCustomerApi } from '/@/api/crm/CrmCustomerApi';
import { listCrmContactApi } from '/@/api/crm/CrmContactApi';
import { listCrmOpportunityApi } from '/@/api/crm/CrmOpportunityApi';
import { listCrmContractApi } from '/@/api/crm/CrmContractApi';
import {
  FOLLOW_UP_TARGET_TYPE,
  FOLLOW_UP_TYPE,
  getOptionLabel,
  renderOptionTag,
  toOptions,
} from '/@/views/crm/constants/crmOptions';

/**
 * 各跟进对象类型对应的下拉数据接口与标签
 */
const TARGET_SELECTORS: {
  type: CrmFollowUpTargetType;
  label: string;
  api: (params: any) => Promise<any>;
}[] = [
  { type: 'lead', label: '线索', api: listCrmLeadApi },
  { type: 'customer', label: '客户', api: listCrmCustomerApi },
  { type: 'contact', label: '联系人', api: listCrmContactApi },
  { type: 'opportunity', label: '商机', api: listCrmOpportunityApi },
  { type: 'contract', label: '合同', api: listCrmContractApi },
];

/**
 * 附件数量的展示文案
 */
function renderAttachmentCount(attachments: string[] | undefined | null) {
  return `${(attachments || []).length}个附件`;
}

/**
 * 表格列
 */
export const columns: BasicColumn[] = [
  {
    title: '跟进对象类型',
    dataIndex: 'targetType',
    width: 100,
    customRender: renderOptionTag(FOLLOW_UP_TARGET_TYPE),
  },
  {
    title: '跟进对象',
    dataIndex: 'targetName',
    width: 160,
  },
  {
    title: '跟进方式',
    dataIndex: 'type',
    width: 90,
    customRender: renderOptionTag(FOLLOW_UP_TYPE),
  },
  {
    title: '跟进内容',
    dataIndex: 'content',
    ellipsis: true,
  },
  {
    title: '记录人',
    dataIndex: 'ownerUserName',
    width: 100,
  },
  {
    title: '跟进时间',
    dataIndex: 'followTime',
    width: 160,
  },
  {
    title: '下次跟进时间',
    dataIndex: 'nextFollowTime',
    width: 160,
  },
  {
    title: '附件',
    dataIndex: 'attachments',
    width: 90,
    customRender: ({ text }) => renderAttachmentCount(text),
  },
];

/**
 * 查询条件
 */
export const queryFormSchema: FormSchema[] = [
  {
    field: 'targetType',
    label: '跟进对象类型',
    component: 'Select',
    componentProps: {
      options: toOptions(FOLLOW_UP_TARGET_TYPE),
      allowClear: true,
    },
    colProps: { span: 6 },
  },
  {
    field: 'type',
    label: '跟进方式',
    component: 'Select',
    componentProps: {
      options: toOptions(FOLLOW_UP_TYPE),
      allowClear: true,
    },
    colProps: { span: 6 },
  },
  {
    field: 'ownerUserName',
    label: '记录人',
    component: 'Input',
    componentProps: {},
    colProps: { span: 6 },
  },
];

/**
 * 查看详情表单
 */
export const retrieveDetailFormSchema: DescItem[] = [
  {
    field: 'targetType',
    label: '跟进对象类型',
    render: (val) => getOptionLabel(FOLLOW_UP_TARGET_TYPE, val),
  },
  {
    field: 'targetName',
    label: '跟进对象',
  },
  {
    field: 'type',
    label: '跟进方式',
    render: (val) => getOptionLabel(FOLLOW_UP_TYPE, val),
  },
  {
    field: 'content',
    label: '跟进内容',
  },
  {
    field: 'ownerUserName',
    label: '记录人',
  },
  {
    field: 'followTime',
    label: '跟进时间',
  },
  {
    field: 'nextFollowTime',
    label: '下次跟进时间',
  },
  {
    field: 'attachments',
    label: '附件',
    render: (val) => renderAttachmentCount(val),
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
 * 跟进对象按类型拆成 5 个下拉字段(xxxId)，仅显示与 targetType 匹配的那个；
 * 提交时在 update-drawer.vue 中把选中的值映射为后端需要的 targetId
 */
export const insertOrUpdateFormSchema: FormSchema[] = [
  {
    field: 'id',
    label: '主键ID(只是为了带过来)',
    component: 'Render',
    show: false,
  },
  {
    field: 'targetType',
    label: '跟进对象类型',
    required: true,
    component: 'Select',
    componentProps: {
      options: toOptions(FOLLOW_UP_TARGET_TYPE),
    },
  },
  ...TARGET_SELECTORS.map(({ type, label, api }): FormSchema => {
    return {
      field: `${type}Id`,
      label,
      required: true,
      component: 'ApiSelect',
      componentProps: {
        api,
        params: { pageNum: 1, pageSize: 10000 },
        labelField: 'name',
        valueField: 'id',
        resultField: 'records',
        showSearch: true,
        optionFilterProp: 'label',
      },
      ifShow: ({ values }) => values.targetType === type,
    };
  }),
  {
    field: 'type',
    label: '跟进方式',
    required: true,
    component: 'Select',
    defaultValue: 0,
    componentProps: {
      options: toOptions(FOLLOW_UP_TYPE),
    },
  },
  {
    field: 'content',
    label: '跟进内容',
    required: true,
    component: 'InputTextArea',
    componentProps: {
      rows: 5,
    },
  },
  {
    field: 'nextFollowTime',
    label: '下次跟进时间',
    component: 'DatePicker',
    componentProps: {
      showTime: true,
      valueFormat: 'YYYY-MM-DD HH:mm:ss',
      style: { width: '100%' },
    },
  },
];
