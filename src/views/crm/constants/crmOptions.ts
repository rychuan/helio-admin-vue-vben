import { h } from 'vue';
import { Tag } from 'ant-design-vue';

/**
 * CRM 枚举选项定义
 * label: 显示文案  value: 存储值  color: Tag 颜色
 */
export interface CrmOptionItem {
  label: string;
  value: string | number;
  color: string;
}

/**
 * 线索状态
 */
export const LEAD_STATUS: CrmOptionItem[] = [
  { label: '待处理', value: 0, color: 'orange' },
  { label: '跟进中', value: 1, color: 'blue' },
  { label: '已转化', value: 2, color: 'green' },
  { label: '无效', value: 3, color: 'default' },
];

/**
 * 线索/客户来源
 */
export const CRM_SOURCE: CrmOptionItem[] = [
  { label: '自主开发', value: 0, color: 'blue' },
  { label: '广告投放', value: 1, color: 'purple' },
  { label: '客户介绍', value: 2, color: 'green' },
  { label: '线上咨询', value: 3, color: 'cyan' },
  { label: '展会活动', value: 4, color: 'magenta' },
  { label: '其他', value: 5, color: 'default' },
];

/**
 * 行业
 */
export const CUSTOMER_INDUSTRY: CrmOptionItem[] = [
  { label: '互联网', value: 0, color: 'blue' },
  { label: '金融', value: 1, color: 'gold' },
  { label: '制造业', value: 2, color: 'orange' },
  { label: '零售', value: 3, color: 'cyan' },
  { label: '教育', value: 4, color: 'green' },
  { label: '医疗', value: 5, color: 'red' },
  { label: '房地产', value: 6, color: 'geekblue' },
  { label: '政府机构', value: 7, color: 'purple' },
  { label: '其他', value: 8, color: 'default' },
];

/**
 * 客户规模
 */
export const CUSTOMER_SCALE: CrmOptionItem[] = [
  { label: '1-20人', value: 0, color: 'default' },
  { label: '20-100人', value: 1, color: 'default' },
  { label: '100-500人', value: 2, color: 'default' },
  { label: '500人以上', value: 3, color: 'default' },
];

/**
 * 客户级别
 */
export const CUSTOMER_LEVEL: CrmOptionItem[] = [
  { label: 'A类(重点客户)', value: 1, color: 'red' },
  { label: 'B类(普通客户)', value: 2, color: 'blue' },
  { label: 'C类(低优先级)', value: 3, color: 'default' },
];

/**
 * 客户状态
 */
export const CUSTOMER_STATUS: CrmOptionItem[] = [
  { label: '潜在', value: 0, color: 'orange' },
  { label: '洽谈中', value: 1, color: 'blue' },
  { label: '成交', value: 2, color: 'green' },
  { label: '流失', value: 3, color: 'default' },
];

/**
 * 商机阶段
 */
export const OPPORTUNITY_STAGE: CrmOptionItem[] = [
  { label: '初步接触', value: 0, color: 'default' },
  { label: '需求确认', value: 1, color: 'blue' },
  { label: '方案报价', value: 2, color: 'cyan' },
  { label: '商务谈判', value: 3, color: 'purple' },
  { label: '赢单', value: 4, color: 'green' },
  { label: '输单', value: 5, color: 'red' },
];

/**
 * 商机阶段对应的默认赢单概率(%)
 */
export const OPPORTUNITY_STAGE_PROBABILITY: Record<number, number> = {
  0: 10,
  1: 30,
  2: 50,
  3: 70,
  4: 100,
  5: 0,
};

/**
 * 跟进方式
 */
export const FOLLOW_UP_TYPE: CrmOptionItem[] = [
  { label: '电话', value: 0, color: 'blue' },
  { label: '拜访', value: 1, color: 'green' },
  { label: '微信', value: 2, color: 'cyan' },
  { label: '邮件', value: 3, color: 'orange' },
  { label: '其他', value: 4, color: 'default' },
];

/**
 * 跟进对象类型
 */
export const FOLLOW_UP_TARGET_TYPE: CrmOptionItem[] = [
  { label: '线索', value: 'lead', color: 'orange' },
  { label: '客户', value: 'customer', color: 'blue' },
  { label: '联系人', value: 'contact', color: 'cyan' },
  { label: '商机', value: 'opportunity', color: 'purple' },
  { label: '合同', value: 'contract', color: 'green' },
];

/**
 * 合同状态
 */
export const CONTRACT_STATUS: CrmOptionItem[] = [
  { label: '草稿', value: 0, color: 'default' },
  { label: '审核中', value: 1, color: 'blue' },
  { label: '履行中', value: 2, color: 'green' },
  { label: '已完成', value: 3, color: 'cyan' },
  { label: '已终止', value: 4, color: 'red' },
];

/**
 * 回款状态
 */
export const RECEIVABLE_STATUS: CrmOptionItem[] = [
  { label: '待回款', value: 0, color: 'orange' },
  { label: '已回款', value: 1, color: 'green' },
  { label: '已逾期', value: 2, color: 'red' },
];

/**
 * 回款方式
 */
export const RECEIVABLE_METHOD: CrmOptionItem[] = [
  { label: '银行转账', value: 0, color: 'blue' },
  { label: '现金', value: 1, color: 'green' },
  { label: '支票', value: 2, color: 'orange' },
  { label: '其他', value: 3, color: 'default' },
];

/**
 * 产品状态
 */
export const PRODUCT_STATUS: CrmOptionItem[] = [
  { label: '下架', value: 0, color: 'red' },
  { label: '上架', value: 1, color: 'green' },
];

/**
 * 性别
 */
export const CRM_GENDER: CrmOptionItem[] = [
  { label: '未知', value: 0, color: 'default' },
  { label: '男', value: 1, color: 'blue' },
  { label: '女', value: 2, color: 'pink' },
];

/**
 * 转为下拉框/单选组组件的 options
 */
export function toOptions(list: CrmOptionItem[]) {
  return list.map(({ label, value }) => ({ label, value }));
}

/**
 * 取某个值对应的选项
 */
export function getOption(list: CrmOptionItem[], value: unknown): CrmOptionItem | undefined {
  return list.find((item) => item.value === value);
}

/**
 * 取某个值对应的显示文案
 */
export function getOptionLabel(list: CrmOptionItem[], value: unknown): string {
  return getOption(list, value)?.label ?? '';
}

/**
 * 生成表格列用的 Tag 渲染函数
 * 用法: { dataIndex: 'status', customRender: renderOptionTag(LEAD_STATUS) }
 */
export function renderOptionTag(list: CrmOptionItem[]) {
  return ({ text }) => {
    const option = getOption(list, text);
    if (!option) {
      return text;
    }
    return h(Tag, { color: option.color }, () => option.label);
  };
}
