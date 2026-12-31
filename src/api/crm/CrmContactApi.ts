import { defHttp } from '/@/utils/http/axios';
import { CrmContactApiResult, CrmContactInsertOrUpdateForm } from './model/CrmContactModel';

enum Api {
  REST = '/api/v1/crm/contacts',
}

/**
 * 联系人-分页列表
 * 支持查询参数: name, customerId, phoneNo, isPrimary
 */
export const listCrmContactApi = (queryForm: any) => {
  return defHttp.get<CrmContactApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 联系人-详情
 */
export const retrieveCrmContactApi = (id: string) => {
  return defHttp.get<CrmContactApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 联系人-新增
 */
export const createCrmContactApi = (insertForm: CrmContactInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 联系人-编辑
 */
export const updateCrmContactApi = (id: string, updateForm: CrmContactInsertOrUpdateForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 联系人-删除
 */
export const deleteCrmContactApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};
