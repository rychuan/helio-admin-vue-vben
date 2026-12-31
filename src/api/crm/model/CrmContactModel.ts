import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 联系人
 */

/*
 ---- REQUEST ----
 */

/**
 * 联系人-新增/编辑请求体
 */
export interface CrmContactInsertOrUpdateForm {
  /**
   * 所属客户ID
   */
  customerId: string;

  /**
   * 姓名
   */
  name: string;

  /**
   * 性别(0未知 1男 2女)
   */
  gender: number;

  /**
   * 职务
   */
  position: string;

  /**
   * 部门
   */
  department: string;

  /**
   * 手机
   */
  phoneNo: string;

  /**
   * 座机
   */
  telephone: string;

  /**
   * 邮箱
   */
  email: string;

  /**
   * 微信
   */
  wechat: string;

  /**
   * 是否主联系人
   */
  isPrimary: boolean;

  /**
   * 生日
   */
  birthday: string;

  /**
   * 地址
   */
  address: string;

  /**
   * 备注
   */
  remark: string;
}

/*
 ---- RESPONSE ----
 */

/**
 * 联系人-通用响应体
 */
export type CrmContactApiResult = CrmContactInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 客户名称(冗余)
     */
    customerName: string;
  };
