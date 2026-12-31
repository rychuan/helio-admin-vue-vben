/**
 * @model CRM 公共模型
 */

/**
 * CRM 通用响应体基础字段
 */
export interface CrmBaseApiResult {
  /**
   * 主键ID
   */
  id: string;

  /**
   * 创建时刻
   */
  createdAt: string;

  /**
   * 更新时刻
   */
  updatedAt: string;
}

/**
 * CRM 分页响应体
 */
export interface CrmPageResult<T> {
  /**
   * 当前页数据
   */
  records: T[];

  /**
   * 总记录数
   */
  total: number;

  /**
   * 当前页码
   */
  pageNum: number;

  /**
   * 每页条数
   */
  pageSize: number;
}

/**
 * 分配负责人请求体
 */
export interface CrmAssignForm {
  /**
   * 目标负责人用户ID
   */
  userId: string;
}

/**
 * 变更状态请求体
 */
export interface CrmStatusForm {
  /**
   * 目标状态
   */
  status: number;
}
