import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 客户
 */

/*
 ---- REQUEST ----
 */

/**
 * 客户-新增/编辑请求体
 */
export interface CrmCustomerInsertOrUpdateForm {
  /**
   * 客户名称
   */
  name: string;

  /**
   * 行业(参考客户行业枚举)
   */
  industry: number;

  /**
   * 规模(0 1-20人 1 20-100人 2 100-500人 3 500人以上)
   */
  scale: number;

  /**
   * 级别(1 A类 2 B类 3 C类)
   */
  level: number;

  /**
   * 来源(参考来源枚举)
   */
  source: number;

  /**
   * 地区(如：上海市/浦东新区)
   */
  region: string;

  /**
   * 详细地址
   */
  address: string;

  /**
   * 网站
   */
  website: string;

  /**
   * 电话
   */
  phoneNo: string;

  /**
   * 邮箱
   */
  email: string;

  /**
   * 备注
   */
  remark: string;
}

/*
 ---- RESPONSE ----
 */

/**
 * 客户-通用响应体
 */
export type CrmCustomerApiResult = CrmCustomerInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 状态(0潜在 1洽谈中 2成交 3流失)
     */
    status: number;

    /**
     * 归属人用户ID(公海客户为空)
     */
    ownerUserId: string;

    /**
     * 归属人姓名(冗余)
     */
    ownerUserName: string;

    /**
     * 是否在公海
     */
    inPool: boolean;

    /**
     * 最近领取时间
     */
    claimTime: string;

    /**
     * 最近跟进时间
     */
    lastFollowTime: string;

    /**
     * 下次跟进时间
     */
    nextFollowTime: string;

    /**
     * 联系人数量(冗余统计)
     */
    contactCount: number;

    /**
     * 商机数量(冗余统计)
     */
    opportunityCount: number;

    /**
     * 累计合同金额(冗余统计)
     */
    contractAmount: number;
  };
