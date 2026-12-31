/**
 * CRM 后台菜单使用的图标集合
 *
 * 本项目通过 vite-plugin-purge-icons 按源码中出现的图标名打包图标，
 * 而菜单图标由后端 sys_menu 表下发，因此必须在此声明一次，保证这些图标被打进产物。
 * 新增 CRM 菜单时请同步维护此列表与后台菜单配置。
 */
export const CRM_MENU_ICONS: Record<string, string> = {
  // CRM 根目录
  crmRoot: 'ant-design:team-outlined',
  // 销售看板
  dashboard: 'ant-design:fund-outlined',
  // 线索管理
  lead: 'ant-design:radar-chart-outlined',
  // 客户管理
  customer: 'ant-design:contacts-outlined',
  // 客户公海
  customerPool: 'ant-design:cloud-outlined',
  // 联系人管理
  contact: 'ant-design:user-outlined',
  // 商机管理
  opportunity: 'ant-design:opportunity-outlined',
  // 商机看板
  opportunityKanban: 'ant-design:appstore-outlined',
  // 跟进记录
  followUp: 'ant-design:message-outlined',
  // 合同管理
  contract: 'ant-design:file-text-outlined',
  // 回款管理
  receivable: 'ant-design:money-collect-outlined',
  // 产品管理
  product: 'ant-design:shopping-outlined',
};
