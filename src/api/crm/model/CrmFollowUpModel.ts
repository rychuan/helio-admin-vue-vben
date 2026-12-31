import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 跟进记录
 */

/**
 * 跟进对象类型
 */
export type CrmFollowUpTargetType = 'lead' | 'customer' | 'contact' | 'opportunity' | 'contract';

/*
 ---- REQUEST ----
 */

/**
 * 跟进记录-新增/编辑请求体
 */
export interface CrmFollowUpInsertOrUpdateForm {
  /**
   * 跟进对象类型
   */
  targetType: CrmFollowUpTargetType;

  /**
   * 跟进对象ID
   */
  targetId: string;

  /**
   * 跟进方式(0电话 1拜访 2微信 3邮件 4其他)
   */
  type: number;

  /**
   * 跟进内容
   */
  content: string;

  /**
   * 下次跟进时间
   */
  nextFollowTime: string;

  /**
   * 附件URL列表
   */
  attachments: string[];
}

/*
 ---- RESPONSE ----
 */

/**
 * 跟进记录-通用响应体
 */
export type CrmFollowUpApiResult = CrmFollowUpInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 跟进对象名称(冗余，如客户名称/商机名称)
     */
    targetName: string;

    /**
     * 记录人用户ID
     */
    ownerUserId: string;

    /**
     * 记录人姓名(冗余)
     */
    ownerUserName: string;

    /**
     * 跟进时间
     */
    followTime: string;
  };
