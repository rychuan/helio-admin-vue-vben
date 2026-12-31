import { defHttp } from '/@/utils/http/axios';
import {
  CrmOpportunityApiResult,
  CrmOpportunityInsertOrUpdateForm,
  CrmOpportunityStageForm,
  CrmOpportunityStageSummary,
} from './model/CrmOpportunityModel';
import { CrmAssignForm } from './model/crmBaseModel';

enum Api {
  REST = '/api/v1/crm/opportunities',
  STAGE_SUMMARY = '/api/v1/crm/opportunities/stage-summary',
}

/**
 * 商机-分页列表
 * 支持查询参数: name, customerId, stage, ownerUserId
 */
export const listCrmOpportunityApi = (queryForm: any) => {
  return defHttp.get<CrmOpportunityApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 商机-按阶段汇总(用于看板列头统计)
 */
export const listCrmOpportunityStageSummaryApi = () => {
  return defHttp.get<CrmOpportunityStageSummary[]>({
    url: Api.STAGE_SUMMARY,
  });
};

/**
 * 商机-详情
 */
export const retrieveCrmOpportunityApi = (id: string) => {
  return defHttp.get<CrmOpportunityApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 商机-新增
 */
export const createCrmOpportunityApi = (insertForm: CrmOpportunityInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 商机-编辑
 */
export const updateCrmOpportunityApi = (
  id: string,
  updateForm: CrmOpportunityInsertOrUpdateForm,
) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 商机-删除
 */
export const deleteCrmOpportunityApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};

/**
 * 商机-变更阶段(含赢单/输单)
 */
export const updateCrmOpportunityStageApi = (id: string, form: CrmOpportunityStageForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/stage`,
    params: form,
  });
};

/**
 * 商机-分配负责人
 */
export const assignCrmOpportunityApi = (id: string, form: CrmAssignForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/assign`,
    params: form,
  });
};
