import { defHttp } from '/@/utils/http/axios';
import { CrmAssignForm, CrmStatusForm } from './model/crmBaseModel';
import {
  CrmLeadApiResult,
  CrmLeadConvertForm,
  CrmLeadInsertOrUpdateForm,
} from './model/CrmLeadModel';

enum Api {
  REST = '/api/v1/crm/leads',
}

/**
 * 线索-分页列表
 * 支持查询参数: name, companyName, status, source, ownerUserId
 */
export const listCrmLeadApi = (queryForm: any) => {
  return defHttp.get<CrmLeadApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 线索-详情
 */
export const retrieveCrmLeadApi = (id: string) => {
  return defHttp.get<CrmLeadApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 线索-新增
 */
export const createCrmLeadApi = (insertForm: CrmLeadInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 线索-编辑
 */
export const updateCrmLeadApi = (id: string, updateForm: CrmLeadInsertOrUpdateForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 线索-删除
 */
export const deleteCrmLeadApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};

/**
 * 线索-变更状态(0待处理 1跟进中 2已转化 3无效)
 */
export const updateCrmLeadStatusApi = (id: string, form: CrmStatusForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/status`,
    params: form,
  });
};

/**
 * 线索-分配负责人
 */
export const assignCrmLeadApi = (id: string, form: CrmAssignForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/assign`,
    params: form,
  });
};

/**
 * 线索-转化为客户/商机
 */
export const convertCrmLeadApi = (id: string, form: CrmLeadConvertForm) => {
  return defHttp.post<void>({
    url: `${Api.REST}/${id}/convert`,
    params: form,
  });
};
