import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 合同
 */

/*
 ---- REQUEST ----
 */

/**
 * 合同-新增/编辑请求体
 */
export interface CrmContractInsertOrUpdateForm {
  /**
   * 合同名称
   */
  name: string;

  /**
   * 客户ID
   */
  customerId: string;

  /**
   * 关联商机ID
   */
  opportunityId: string;

  /**
   * 合同编号
   */
  contractNo: string;

  /**
   * 合同金额
   */
  amount: number;

  /**
   * 签约日期
   */
  signDate: string;

  /**
   * 生效日期
   */
  effectiveDate: string;

  /**
   * 到期日期
   */
  expiryDate: string;

  /**
   * 付款条款
   */
  paymentTerms: string;

  /**
   * 备注
   */
  remark: string;
}

/**
 * 合同-审核请求体
 */
export interface CrmContractAuditForm {
  /**
   * 审核结果(true 通过 -> 履行中; false 驳回 -> 草稿)
   */
  approved: boolean;

  /**
   * 审核意见
   */
  opinion?: string;
}

/*
 ---- RESPONSE ----
 */

/**
 * 合同-通用响应体
 */
export type CrmContractApiResult = CrmContractInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 客户名称(冗余)
     */
    customerName: string;

    /**
     * 商机名称(冗余)
     */
    opportunityName: string;

    /**
     * 归属人用户ID
     */
    ownerUserId: string;

    /**
     * 归属人姓名(冗余)
     */
    ownerUserName: string;

    /**
     * 状态(0草稿 1审核中 2履行中 3已完成 4已终止)
     */
    status: number;

    /**
     * 审核意见
     */
    auditOpinion: string;

    /**
     * 已回款金额(冗余统计)
     */
    receivedAmount: number;
  };
