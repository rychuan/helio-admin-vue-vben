import { defHttp } from '/@/utils/http/axios';
import {
  CrmReceivableApiResult,
  CrmReceivableConfirmForm,
  CrmReceivableInsertOrUpdateForm,
} from './model/CrmReceivableModel';

enum Api {
  REST = '/api/v1/crm/receivables',
}

/**
 * 回款-分页列表
 * 支持查询参数: contractId, customerId, status
 */
export const listCrmReceivableApi = (queryForm: any) => {
  return defHttp.get<CrmReceivableApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 回款-详情
 */
export const retrieveCrmReceivableApi = (id: string) => {
  return defHttp.get<CrmReceivableApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 回款-新增
 */
export const createCrmReceivableApi = (insertForm: CrmReceivableInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 回款-编辑
 */
export const updateCrmReceivableApi = (id: string, updateForm: CrmReceivableInsertOrUpdateForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 回款-删除
 */
export const deleteCrmReceivableApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};

/**
 * 回款-确认回款
 */
export const confirmCrmReceivableApi = (id: string, form: CrmReceivableConfirmForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/confirm`,
    params: form,
  });
};
