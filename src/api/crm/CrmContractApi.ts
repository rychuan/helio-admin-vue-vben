import { defHttp } from '/@/utils/http/axios';
import {
  CrmContractApiResult,
  CrmContractAuditForm,
  CrmContractInsertOrUpdateForm,
} from './model/CrmContractModel';

enum Api {
  REST = '/api/v1/crm/contracts',
}

/**
 * 合同-分页列表
 * 支持查询参数: name, contractNo, customerId, status, ownerUserId
 */
export const listCrmContractApi = (queryForm: any) => {
  return defHttp.get<CrmContractApiResult[]>({
    url: Api.REST,
    params: queryForm,
  });
};

/**
 * 合同-详情
 */
export const retrieveCrmContractApi = (id: string) => {
  return defHttp.get<CrmContractApiResult>({
    url: `${Api.REST}/${id}`,
  });
};

/**
 * 合同-新增
 */
export const createCrmContractApi = (insertForm: CrmContractInsertOrUpdateForm) => {
  return defHttp.post<void>({
    url: Api.REST,
    params: insertForm,
  });
};

/**
 * 合同-编辑
 */
export const updateCrmContractApi = (id: string, updateForm: CrmContractInsertOrUpdateForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}`,
    params: updateForm,
  });
};

/**
 * 合同-删除
 */
export const deleteCrmContractApi = (ids: string[]) => {
  return defHttp.delete<void>({
    url: Api.REST,
    params: {
      ids: ids,
    },
  });
};

/**
 * 合同-提交审核(草稿 -> 审核中)
 */
export const submitCrmContractApi = (id: string) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/submit`,
  });
};

/**
 * 合同-审核(审核中 -> 履行中 / 驳回草稿)
 */
export const auditCrmContractApi = (id: string, form: CrmContractAuditForm) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/audit`,
    params: form,
  });
};

/**
 * 合同-终止(履行中 -> 已终止)
 */
export const terminateCrmContractApi = (id: string) => {
  return defHttp.put<void>({
    url: `${Api.REST}/${id}/terminate`,
  });
};
