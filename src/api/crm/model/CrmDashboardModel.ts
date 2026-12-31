/**
 * @model 销售看板
 */

/**
 * 看板-核心指标汇总
 */
export interface CrmDashboardSummary {
  /**
   * 线索总数
   */
  leadCount: number;

  /**
   * 线索转化率(0-100)
   */
  leadConversionRate: number;

  /**
   * 客户总数(不含公海)
   */
  customerCount: number;

  /**
   * 公海客户数
   */
  poolCustomerCount: number;

  /**
   * 进行中商机数量
   */
  opportunityCount: number;

  /**
   * 进行中商机预计金额合计
   */
  opportunityAmount: number;

  /**
   * 赢单金额合计
   */
  opportunityWonAmount: number;

  /**
   * 合同总数
   */
  contractCount: number;

  /**
   * 合同金额合计
   */
  contractAmount: number;

  /**
   * 待回款金额合计
   */
  receivablePendingAmount: number;

  /**
   * 已回款金额合计
   */
  receivedAmount: number;
}

/**
 * 看板-商机阶段分布
 */
export interface CrmDashboardStageItem {
  /**
   * 阶段
   */
  stage: number;

  /**
   * 商机数量
   */
  count: number;

  /**
   * 金额合计
   */
  amount: number;
}

/**
 * 看板-近 N 月趋势
 */
export interface CrmDashboardTrendItem {
  /**
   * 月份(yyyy-MM)
   */
  month: string;

  /**
   * 当月签约合同金额
   */
  contractAmount: number;

  /**
   * 当月回款金额
   */
  receivedAmount: number;

  /**
   * 当月新增客户数
   */
  newCustomerCount: number;
}

/**
 * 看板-销售业绩排行
 */
export interface CrmDashboardRankingItem {
  /**
   * 用户ID
   */
  userId: string;

  /**
   * 用户姓名
   */
  userName: string;

  /**
   * 合同金额合计
   */
  contractAmount: number;

  /**
   * 回款金额合计
   */
  receivedAmount: number;

  /**
   * 赢单数量
   */
  opportunityWonCount: number;
}
