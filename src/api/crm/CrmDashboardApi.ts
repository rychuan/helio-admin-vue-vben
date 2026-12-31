import { defHttp } from '/@/utils/http/axios';
import {
  CrmDashboardRankingItem,
  CrmDashboardStageItem,
  CrmDashboardSummary,
  CrmDashboardTrendItem,
} from './model/CrmDashboardModel';

enum Api {
  SUMMARY = '/api/v1/crm/dashboard/summary',
  PIPELINE = '/api/v1/crm/dashboard/pipeline',
  TREND = '/api/v1/crm/dashboard/trend',
  RANKING = '/api/v1/crm/dashboard/ranking',
}

/**
 * 看板-核心指标汇总
 */
export const getCrmDashboardSummaryApi = () => {
  return defHttp.get<CrmDashboardSummary>({
    url: Api.SUMMARY,
  });
};

/**
 * 看板-商机阶段分布
 */
export const getCrmDashboardPipelineApi = () => {
  return defHttp.get<CrmDashboardStageItem[]>({
    url: Api.PIPELINE,
  });
};

/**
 * 看板-近 6 个月趋势
 */
export const getCrmDashboardTrendApi = () => {
  return defHttp.get<CrmDashboardTrendItem[]>({
    url: Api.TREND,
  });
};

/**
 * 看板-销售业绩排行(前 10)
 */
export const getCrmDashboardRankingApi = () => {
  return defHttp.get<CrmDashboardRankingItem[]>({
    url: Api.RANKING,
  });
};
