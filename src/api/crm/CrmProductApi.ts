import { defHttp } from '/@/utils/http/axios';
import { CrmProductApiResult, CrmProductInsertOrUpdateForm } from './model/CrmProductModel';

enum Api {
  REST = '/api/v1/crm/products',
  ALL = '/api/v1/crm/products/all',
}

/**
 * 产品-分页列表
 * 支持查询参数: name, code, category, status
 */
export const listCrmProductApi = (queryForm: any) => {
  return defHttp.get<CrmProductApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 产品-全部上架产品(不分页，用于下拉选择)
 */
export const listAllCrmProductApi = () => {
  return defHttp.get<CrmProductApiResult[]>({
    url: Api.ALL,
  });
};

/**
 * 产品-详情
 */
export const retrieveCrmProductApi = (id: string) => {
  return defHttp.get<CrmProductApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 产品-新增
 */
export const createCrmProductApi = (insertForm: CrmProductInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 产品-编辑
 */
export const updateCrmProductApi = (id: string, updateForm: CrmProductInsertOrUpdateForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 产品-删除
 */
export const deleteCrmProductApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};

/**
 * 产品-上下架
 */
export const updateCrmProductStatusApi = (id: string, status: number) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/status`,
    params: {
      status,
    },
  });
};
