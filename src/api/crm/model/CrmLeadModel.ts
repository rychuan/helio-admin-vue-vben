import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 线索
 */

/*
 ---- REQUEST ----
 */

/**
 * 线索-新增/编辑请求体
 */
export interface CrmLeadInsertOrUpdateForm {
  /**
   * 线索名称
   */
  name: string;

  /**
   * 公司名称
   */
  companyName: string;

  /**
   * 联系人姓名
   */
  contactName: string;

  /**
   * 手机号
   */
  phoneNo: string;

  /**
   * 邮箱
   */
  email: string;

  /**
   * 来源(0自主开发 1广告投放 2客户介绍 3线上咨询 4展会活动 5其他)
   */
  source: number;

  /**
   * 行业(参考客户行业枚举)
   */
  industry: number;

  /**
   * 预算
   */
  budget: number;

  /**
   * 备注
   */
  remark: string;
}

/**
 * 线索-转化请求体
 */
export interface CrmLeadConvertForm {
  /**
   * 是否同时新建客户(为 false 时需传 customerId 合并到已有客户)
   */
  createCustomer: boolean;

  /**
   * 合并到已有客户时的客户ID
   */
  customerId?: string;

  /**
   * 是否同时新建商机
   */
  createOpportunity: boolean;

  /**
   * 新建商机的名称
   */
  opportunityName?: string;

  /**
   * 新建商机的预计金额
   */
  opportunityAmount?: number;
}

/*
 ---- RESPONSE ----
 */

/**
 * 线索-通用响应体
 */
export type CrmLeadApiResult = CrmLeadInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 状态(0待处理 1跟进中 2已转化 3无效)
     */
    status: number;

    /**
     * 归属人用户ID
     */
    ownerUserId: string;

    /**
     * 归属人姓名(冗余)
     */
    ownerUserName: string;

    /**
     * 转化后生成的客户ID
     */
    convertedCustomerId: string;

    /**
     * 最近跟进时间
     */
    lastFollowTime: string;

    /**
     * 下次跟进时间
     */
    nextFollowTime: string;
  };
