import { CrmBaseApiResult } from './crmBaseModel';

/**
 * @model 产品
 */

/*
 ---- REQUEST ----
 */

/**
 * 产品-新增/编辑请求体
 */
export interface CrmProductInsertOrUpdateForm {
  /**
   * 产品名称
   */
  name: string;

  /**
   * 产品编码
   */
  code: string;

  /**
   * 产品分类
   */
  category: string;

  /**
   * 单位(如：个/套/年)
   */
  unit: string;

  /**
   * 标准售价
   */
  price: number;

  /**
   * 产品描述
   */
  description: string;
}

/*
 ---- RESPONSE ----
 */

/**
 * 产品-通用响应体
 */
export type CrmProductApiResult = CrmProductInsertOrUpdateForm &
  CrmBaseApiResult & {
    /**
     * 状态(0下架 1上架)
     */
    status: number;
  };
