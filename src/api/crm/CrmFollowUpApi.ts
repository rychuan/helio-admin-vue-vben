import { defHttp } from '/@/utils/http/axios';
import {
  CrmFollowUpApiResult,
  CrmFollowUpInsertOrUpdateForm,
  CrmFollowUpTargetType,
} from './model/CrmFollowUpModel';

enum Api {
  REST = '/api/v1/crm/follow-ups',
}

/**
 * 跟进记录-分页列表
 * 支持查询参数: targetType, targetId, type, ownerUserId
 */
export const listCrmFollowUpApi = (queryForm: any) => {
  return defHttp.get<CrmFollowUpApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 跟进记录-取某对象最近 N 条(用于详情页时间线)
 */
export const listCrmFollowUpByTargetApi = (
  targetType: CrmFollowUpTargetType,
  targetId: string,
  pageSize = 50,
) => {
  return listCrmFollowUpApi({ targetType, targetId, pageNum: 1, pageSize });
};

/**
 * 跟进记录-详情
 */
export const retrieveCrmFollowUpApi = (id: string) => {
  return defHttp.get<CrmFollowUpApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 跟进记录-新增
 */
export const createCrmFollowUpApi = (insertForm: CrmFollowUpInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 跟进记录-编辑
 */
export const updateCrmFollowUpApi = (id: string, updateForm: CrmFollowUpInsertOrUpdateForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 跟进记录-删除
 */
export const deleteCrmFollowUpApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};
