import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 商机
 */

/*
 ---- REQUEST ----
 */

/**
 * 商机-关联产品行
 */
export interface CrmOpportunityProductForm {
  /**
   * 产品ID
   */
  productId: string;

  /**
   * 数量
   */
  quantity: number;

  /**
   * 成交单价
   */
  unitPrice: number;

  /**
   * 折扣(0-100，表示百分比)
   */
  discount: number;
}

/**
 * 商机-新增/编辑请求体
 */
export interface CrmOpportunityInsertOrUpdateForm {
  /**
   * 商机名称
   */
  name: string;

  /**
   * 客户ID
   */
  customerId: string;

  /**
   * 联系人ID
   */
  contactId: string;

  /**
   * 预计成交金额
   */
  amount: number;

  /**
   * 阶段(0初步接触 1需求确认 2方案报价 3商务谈判 4赢单 5输单)
   */
  stage: number;

  /**
   * 预计成交日期
   */
  expectedCloseDate: string;

  /**
   * 关联产品
   */
  products: CrmOpportunityProductForm[];

  /**
   * 备注
   */
  remark: string;
}

/**
 * 商机-变更阶段请求体
 */
export interface CrmOpportunityStageForm {
  /**
   * 目标阶段
   */
  stage: number;

  /**
   * 输单原因(阶段=5 时必填)
   */
  loseReason?: string;

  /**
   * 实际成交金额(阶段=4 时必填)
   */
  actualAmount?: number;
}

/*
 ---- RESPONSE ----
 */

/**
 * 商机-关联产品响应行
 */
export interface CrmOpportunityProductApiResult extends CrmOpportunityProductForm {
  /**
   * 关联行ID
   */
  id: string;

  /**
   * 产品名称(冗余)
   */
  productName: string;

  /**
   * 产品单位(冗余)
   */
  unit: string;

  /**
   * 折后小计(冗余) = quantity * unitPrice * (1 - discount/100)
   */
  subtotal: number;
}

/**
 * 商机-通用响应体
 */
export type CrmOpportunityApiResult = CrmOpportunityInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 客户名称(冗余)
     */
    customerName: string;

    /**
     * 联系人姓名(冗余)
     */
    contactName: string;

    /**
     * 归属人用户ID
     */
    ownerUserId: string;

    /**
     * 归属人姓名(冗余)
     */
    ownerUserName: string;

    /**
     * 赢单概率(由阶段推导，后端计算，0-100)
     */
    probability: number;

    /**
     * 输单原因
     */
    loseReason: string;

    /**
     * 实际成交金额
     */
    actualAmount: number;

    /**
     * 最近跟进时间
     */
    lastFollowTime: string;

    /**
     * 关联产品
     */
    products: CrmOpportunityProductApiResult[];
  };

/**
 * 商机看板-按阶段汇总
 */
export interface CrmOpportunityStageSummary {
  /**
   * 阶段
   */
  stage: number;

  /**
   * 商机数量
   */
  count: number;

  /**
   * 商机金额合计
   */
  amount: number;
}
