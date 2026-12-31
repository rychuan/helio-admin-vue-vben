import { defHttp } from '/@/utils/http/axios';
import { CrmAssignForm } from './model/crmBaseModel';
import { CrmCustomerApiResult, CrmCustomerInsertOrUpdateForm } from './model/CrmCustomerModel';

enum Api {
  REST = '/api/v1/crm/customers',
  POOL = '/api/v1/crm/customers/pool',
}

/**
 * 客户-分页列表(不含公海)
 * 支持查询参数: name, industry, level, status, source, ownerUserId
 */
export const listCrmCustomerApi = (queryForm: any) => {
  return defHttp.get<CrmCustomerApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 客户公海-分页列表
 * 支持查询参数: name, industry, level, source
 */
export const listCrmCustomerPoolApi = (queryForm: any) => {
  return defHttp.get<CrmCustomerApiResult[]>({
    url: Api.POOL,
    params: queryForm,
  });
};

/**
 * 客户-详情
 */
export const retrieveCrmCustomerApi = (id: string) => {
  return defHttp.get<CrmCustomerApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 客户-新增
 */
export const createCrmCustomerApi = (insertForm: CrmCustomerInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 客户-编辑
 */
export const updateCrmCustomerApi = (id: string, updateForm: CrmCustomerInsertOrUpdateForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 客户-删除
 */
export const deleteCrmCustomerApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};

/**
 * 客户-分配负责人
 */
export const assignCrmCustomerApi = (id: string, form: CrmAssignForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/assign`,
    params: form,
  });
};

/**
 * 客户-放入公海(释放负责人)
 */
export const releaseCrmCustomerApi = (ids: string[]) => {
  return defHttp.put<void>({
    url: `${Api.REST}/release`,
    params: {
      ids: ids,
    },
  });
};

/**
 * 客户-从公海领取(归属为当前登录用户)
 */
export const claimCrmCustomerApi = (ids: string[]) => {
  return defHttp.put<void>({
    url: `${Api.REST}/claim`,
    params: {
      ids: ids,
    },
  });
};
