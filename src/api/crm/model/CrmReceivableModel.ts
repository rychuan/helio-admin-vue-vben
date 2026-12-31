import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 回款
 */

/*
 ---- REQUEST ----
 */

/**
 * 回款-新增/编辑请求体
 */
export interface CrmReceivableInsertOrUpdateForm {
  /**
   * 合同ID
   */
  contractId: string;

  /**
   * 计划回款金额
   */
  amount: number;

  /**
   * 计划回款日期
   */
  plannedDate: string;

  /**
   * 备注
   */
  remark: string;
}

/**
 * 回款-确认回款请求体
 */
export interface CrmReceivableConfirmForm {
  /**
   * 实际回款金额
   */
  actualAmount: number;

  /**
   * 实际回款日期
   */
  actualDate: string;

  /**
   * 回款方式(0银行转账 1现金 2支票 3其他)
   */
  paymentMethod: number;

  /**
   * 备注
   */
  remark?: string;
}

/*
 ---- RESPONSE ----
 */

/**
 * 回款-通用响应体
 */
export type CrmReceivableApiResult = CrmReceivableInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 合同名称(冗余)
     */
    contractName: string;

    /**
     * 客户名称(冗余)
     */
    customerName: string;

    /**
     * 状态(0待回款 1已回款 2已逾期)
     */
    status: number;

    /**
     * 实际回款金额
     */
    actualAmount: number;

    /**
     * 实际回款日期
     */
    actualDate: string;

    /**
     * 回款方式(0银行转账 1现金 2支票 3其他)
     */
    paymentMethod: number;
  };
