# CRM 功能设计文档（标准 B2B 销售 CRM）

> 适用项目：`helio-admin-vue-vben` 前端 + Helio 后端（Spring Boot）前端代码位置：`src/api/crm/**`（接口契约）、`src/views/crm/**`（页面）本文档是前后端的契约：接口定义、数据模型、权限码、后台菜单配置。

---

## 1. 业务流程与模块关系

```
线索(Lead) ──转化──▶ 客户(Customer) ──1:N──▶ 联系人(Contact)
                      │
                      ├──1:N──▶ 商机(Opportunity) ──关联──▶ 产品(Product)
                      │                │
                      │                └──转合同──▶ 合同(Contract) ──1:N──▶ 回款(Receivable)
                      │
                      └──1:N──▶ 跟进记录(FollowUp)  (可关联 lead/customer/contact/opportunity/contract)

客户公海(Customer Pool): 无负责人的客户统一存放，销售可自助领取；负责人可将客户放回公海。
销售看板(Dashboard): 聚合统计线索/客户/商机/合同/回款。
```

| 模块       | 前端页面                  | 说明                                                   |
| ---------- | ------------------------- | ------------------------------------------------------ |
| 销售看板   | `/crm/dashboard`          | 核心指标、商机漏斗、趋势、业绩排行                     |
| 线索管理   | `/crm/lead`               | 线索 CRUD、分配、转化(→ 客户+商机)、标记无效           |
| 客户管理   | `/crm/customer`           | 客户 CRUD、分配、放入公海、详情(联系人/商机/合同/跟进) |
| 客户公海   | `/crm/Customer/pool`      | 公海客户列表、领取                                     |
| 联系人管理 | `/crm/contact`            | 联系人 CRUD                                            |
| 商机管理   | `/crm/opportunity`        | 商机 CRUD、阶段推进、赢单/输单、分配                   |
| 商机看板   | `/crm/Opportunity/kanban` | 按阶段分列、拖拽推进阶段                               |
| 跟进记录   | `/crm/follow-up`          | 跟进记录 CRUD                                          |
| 合同管理   | `/crm/contract`           | 合同 CRUD、提交审核、审核、终止                        |
| 回款管理   | `/crm/receivable`         | 回款计划 CRUD、确认回款                                |
| 产品管理   | `/crm/product`            | 产品 CRUD、上下架                                      |

---

## 2. 通用约定

| 项目 | 约定 |
| --- | --- |
| 接口前缀 | `/api/v1/crm/{resources}` |
| 响应体 | `{ "code": 200, "data": ..., "msg": "..." }`，`code=200` 表示成功（与 Helio 现有约定一致） |
| 分页入参 | `pageNum`(从 1 起)、`pageSize` |
| 分页出参 | `{ "records": [], "total": 0, "pageNum": 1, "pageSize": 10 }` |
| 主键 | 字符串雪花 ID，字段名 `id` |
| 时间格式 | `yyyy-MM-dd HH:mm:ss`；日期字段(如 `signDate`)为 `yyyy-MM-dd` |
| 金额 | 数值类型(后端建议 BigDecimal)，单位元 |
| 删除 | `DELETE /api/v1/crm/{resources}`，`ids` 以数组传递（query: `ids=1&ids=2`） |
| 负责人 | `ownerUserId` 存用户 ID，列表/详情冗余返回 `ownerUserName` 供展示 |
| 权限校验 | 后端接口需校验对应权限码（见第 5 节），前端按钮通过 `hasPermission('资源:动作')` 控制显隐 |

---

## 3. 数据模型

### 3.1 线索 CrmLead

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | string | - | 主键 |
| name | string | 是 | 线索名称 |
| companyName | string | 是 | 公司名称 |
| contactName | string | 是 | 联系人姓名 |
| phoneNo | string | 是 | 手机号 |
| email | string | 否 | 邮箱 |
| source | number | 否 | 来源：0 自主开发 1 广告投放 2 客户介绍 3 线上咨询 4 展会活动 5 其他 |
| industry | number | 否 | 行业：见 3.2 |
| budget | number | 否 | 预算 |
| status | number | - | 状态：0 待处理 1 跟进中 2 已转化 3 无效（后端维护） |
| ownerUserId | string | - | 归属人 |
| ownerUserName | string | - | 归属人姓名(冗余) |
| convertedCustomerId | string | - | 转化后的客户 ID |
| lastFollowTime / nextFollowTime | string | - | 冗余，由跟进记录写入时更新 |
| remark | string | 否 | 备注 |
| createdAt / updatedAt | string | - | 创建/更新时刻 |

### 3.2 客户 CrmCustomer

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | string | - | 主键 |
| name | string | 是 | 客户名称 |
| industry | number | 否 | 行业：0 互联网 1 金融 2 制造业 3 零售 4 教育 5 医疗 6 房地产 7 政府机构 8 其他 |
| scale | number | 否 | 规模：0 1-20 人 1 20-100 人 2 100-500 人 3 500 人以上 |
| level | number | 否 | 级别：1 A 类(重点) 2 B 类(普通) 3 C 类(低优先级) |
| source | number | 否 | 来源：同 3.1 |
| region | string | 否 | 地区 |
| address | string | 否 | 详细地址 |
| website | string | 否 | 网站 |
| phoneNo | string | 否 | 电话 |
| email | string | 否 | 邮箱 |
| status | number | - | 状态：0 潜在 1 洽谈中 2 成交 3 流失（后端维护） |
| ownerUserId / ownerUserName | string | - | 负责人（公海客户为空） |
| inPool | boolean | - | 是否在公海 |
| claimTime | string | - | 最近领取时间 |
| lastFollowTime / nextFollowTime | string | - | 冗余 |
| contactCount / opportunityCount | number | - | 冗余统计 |
| contractAmount | number | - | 累计合同金额(冗余统计) |
| remark | string | 否 | 备注 |
| createdAt / updatedAt | string | - | 创建/更新时刻 |

### 3.3 联系人 CrmContact

| 字段                  | 类型    | 必填 | 说明                         |
| --------------------- | ------- | ---- | ---------------------------- |
| id                    | string  | -    | 主键                         |
| customerId            | string  | 是   | 所属客户                     |
| customerName          | string  | -    | 客户名称(冗余)               |
| name                  | string  | 是   | 姓名                         |
| gender                | number  | 否   | 0 未知 1 男 2 女             |
| position              | string  | 否   | 职务                         |
| department            | string  | 否   | 部门                         |
| phoneNo               | string  | 是   | 手机                         |
| telephone             | string  | 否   | 座机                         |
| email                 | string  | 否   | 邮箱                         |
| wechat                | string  | 否   | 微信                         |
| isPrimary             | boolean | 否   | 是否主联系人（同一客户唯一） |
| birthday              | string  | 否   | 生日 `yyyy-MM-dd`            |
| address               | string  | 否   | 地址                         |
| remark                | string  | 否   | 备注                         |
| createdAt / updatedAt | string  | -    | 创建/更新时刻                |

### 3.4 商机 CrmOpportunity

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | string | - | 主键 |
| name | string | 是 | 商机名称 |
| customerId | string | 是 | 客户 |
| customerName | string | - | 客户名称(冗余) |
| contactId | string | 否 | 联系人 |
| contactName | string | - | 联系人姓名(冗余) |
| amount | number | 是 | 预计成交金额 |
| stage | number | 是 | 阶段：0 初步接触 1 需求确认 2 方案报价 3 商务谈判 4 赢单 5 输单 |
| probability | number | - | 赢单概率(后端按阶段推导：10/30/50/70/100/0) |
| expectedCloseDate | string | 否 | 预计成交日期 `yyyy-MM-dd` |
| ownerUserId / ownerUserName | string | - | 负责人 |
| loseReason | string | 否 | 输单原因(输单必填) |
| actualAmount | number | 否 | 实际成交金额(赢单必填) |
| lastFollowTime | string | - | 最近跟进时间(冗余) |
| products | CrmOpportunityProduct[] | 否 | 关联产品行 |
| remark | string | 否 | 备注 |
| createdAt / updatedAt | string | - | 创建/更新时刻 |

商机产品行 `CrmOpportunityProduct`：`id`、`productId`、`productName`(冗余)、`unit`(冗余)、`quantity`、`unitPrice`、`discount`(0-100 百分比)、`subtotal`(冗余 = quantity × unitPrice × (1 − discount/100))。

### 3.5 跟进记录 CrmFollowUp

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | string | - | 主键 |
| targetType | string | 是 | `lead` / `customer` / `contact` / `opportunity` / `contract` |
| targetId | string | 是 | 跟进对象 ID |
| targetName | string | - | 对象名称(冗余) |
| type | number | 是 | 跟进方式：0 电话 1 拜访 2 微信 3 邮件 4 其他 |
| content | string | 是 | 跟进内容 |
| nextFollowTime | string | 否 | 下次跟进时间 |
| attachments | string[] | 否 | 附件 URL 列表 |
| ownerUserId / ownerUserName | string | - | 记录人 |
| followTime | string | - | 跟进时间 |
| createdAt / updatedAt | string | - | 创建/更新时刻 |

### 3.6 合同 CrmContract

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | string | - | 主键 |
| name | string | 是 | 合同名称 |
| contractNo | string | 是 | 合同编号（建议后端生成或唯一校验） |
| customerId | string | 是 | 客户 |
| customerName | string | - | 客户名称(冗余) |
| opportunityId | string | 否 | 关联商机 |
| opportunityName | string | - | 商机名称(冗余) |
| amount | number | 是 | 合同金额 |
| signDate / effectiveDate / expiryDate | string | 否 | 签约/生效/到期日期 `yyyy-MM-dd` |
| paymentTerms | string | 否 | 付款条款 |
| status | number | - | 状态：0 草稿 1 审核中 2 履行中 3 已完成 4 已终止（后端维护） |
| auditOpinion | string | - | 审核意见 |
| ownerUserId / ownerUserName | string | - | 负责人 |
| receivedAmount | number | - | 已回款金额(冗余统计) |
| remark | string | 否 | 备注 |
| createdAt / updatedAt | string | - | 创建/更新时刻 |

合同状态机：`草稿 --提交审核--> 审核中 --通过--> 履行中 --全部回款--> 已完成`；`审核中 --驳回--> 草稿`；`履行中 --终止--> 已终止`。

### 3.7 回款 CrmReceivable

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | string | - | 主键 |
| contractId | string | 是 | 合同 |
| contractName / customerName | string | - | 合同名/客户名(冗余) |
| amount | number | 是 | 计划回款金额 |
| plannedDate | string | 是 | 计划回款日期 `yyyy-MM-dd` |
| status | number | - | 状态：0 待回款 1 已回款 2 已逾期（后端维护） |
| actualAmount / actualDate | number / string | - | 实际回款金额 / 日期 |
| paymentMethod | number | - | 回款方式：0 银行转账 1 现金 2 支票 3 其他 |
| remark | string | 否 | 备注 |
| createdAt / updatedAt | string | - | 创建/更新时刻 |

### 3.8 产品 CrmProduct

| 字段                  | 类型   | 必填 | 说明                |
| --------------------- | ------ | ---- | ------------------- |
| id                    | string | -    | 主键                |
| name                  | string | 是   | 产品名称            |
| code                  | string | 是   | 产品编码（唯一）    |
| category              | string | 是   | 分类                |
| unit                  | string | 是   | 单位                |
| price                 | number | 是   | 标准售价            |
| description           | string | 否   | 描述                |
| status                | number | -    | 状态：0 下架 1 上架 |
| createdAt / updatedAt | string | -    | 创建/更新时刻       |

---

## 4. 接口契约

所有接口需携带 Helio 登录态。下表「权限码」指后端需校验、前端用于按钮显隐的权限字符串。

### 4.1 线索 `/api/v1/crm/leads`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/leads` | query: `pageNum, pageSize, name, companyName, status, source, ownerUserId` | 分页 `CrmLead` | `CrmLead:list` |
| GET | `/api/v1/crm/leads/{id}` | path: `id` | `CrmLead` | `CrmLead:retrieve` |
| POST | `/api/v1/crm/leads` | body: `CrmLeadInsertOrUpdateForm` | - | `CrmLead:create` |
| PUT | `/api/v1/crm/leads/{id}` | body: `CrmLeadInsertOrUpdateForm` | - | `CrmLead:update` |
| DELETE | `/api/v1/crm/leads` | query: `ids[]` | - | `CrmLead:delete` |
| PUT | `/api/v1/crm/leads/{id}/status` | body: `{ status }` | - | `CrmLead:update` |
| PUT | `/api/v1/crm/leads/{id}/assign` | body: `{ userId }` | - | `CrmLead:assign` |
| POST | `/api/v1/crm/leads/{id}/convert` | body: `{ createCustomer, customerId?, createOpportunity, opportunityName?, opportunityAmount? }` | - | `CrmLead:convert` |

转化规则：`createCustomer=true` 时用线索的公司/联系人/来源/行业等信息新建客户并把线索联系人写入该客户的主联系人；`createCustomer=false` 时合并到 `customerId` 指定的已有客户。`createOpportunity=true` 时在目标客户下创建商机。转化后线索 `status=2`，写入 `convertedCustomerId`。

### 4.2 客户 `/api/v1/crm/customers`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/customers` | query: `pageNum, pageSize, name, industry, level, status, source, ownerUserId` | 分页 `CrmCustomer`(不含公海) | `CrmCustomer:list` |
| GET | `/api/v1/crm/customers/pool` | query: `pageNum, pageSize, name, industry, level, source` | 分页 `CrmCustomer`(仅公海) | `CrmCustomer:pool` |
| GET | `/api/v1/crm/customers/{id}` | path: `id` | `CrmCustomer` | `CrmCustomer:retrieve` |
| POST | `/api/v1/crm/customers` | body: `CrmCustomerInsertOrUpdateForm` | - | `CrmCustomer:create` |
| PUT | `/api/v1/crm/customers/{id}` | body: `CrmCustomerInsertOrUpdateForm` | - | `CrmCustomer:update` |
| DELETE | `/api/v1/crm/customers` | query: `ids[]` | - | `CrmCustomer:delete` |
| PUT | `/api/v1/crm/customers/{id}/assign` | body: `{ userId }` | - | `CrmCustomer:assign` |
| PUT | `/api/v1/crm/customers/release` | body: `{ ids[] }` | - | `CrmCustomer:release` |
| PUT | `/api/v1/crm/customers/claim` | body: `{ ids[] }` | - | `CrmCustomer:claim` |

释放：清空 `ownerUserId`，`inPool=true`。领取：`ownerUserId=当前用户`，`inPool=false`，记录 `claimTime`。新建客户的 `ownerUserId` 默认为创建人。

### 4.3 联系人 `/api/v1/crm/contacts`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/contacts` | query: `pageNum, pageSize, name, customerId, phoneNo, isPrimary` | 分页 `CrmContact` | `CrmContact:list` |
| GET | `/api/v1/crm/contacts/{id}` | path: `id` | `CrmContact` | `CrmContact:retrieve` |
| POST | `/api/v1/crm/contacts` | body: `CrmContactInsertOrUpdateForm` | - | `CrmContact:create` |
| PUT | `/api/v1/crm/contacts/{id}` | body: `CrmContactInsertOrUpdateForm` | - | `CrmContact:update` |
| DELETE | `/api/v1/crm/contacts` | query: `ids[]` | - | `CrmContact:delete` |

### 4.4 商机 `/api/v1/crm/opportunities`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/opportunities` | query: `pageNum, pageSize, name, customerId, stage, ownerUserId` | 分页 `CrmOpportunity` | `CrmOpportunity:list` |
| GET | `/api/v1/crm/opportunities/stage-summary` | - | `CrmOpportunityStageSummary[]`: `{ stage, count, amount }` | `CrmOpportunity:list` |
| GET | `/api/v1/crm/opportunities/{id}` | path: `id` | `CrmOpportunity` | `CrmOpportunity:retrieve` |
| POST | `/api/v1/crm/opportunities` | body: `CrmOpportunityInsertOrUpdateForm`(含 `products[]`) | - | `CrmOpportunity:create` |
| PUT | `/api/v1/crm/opportunities/{id}` | body: 同上 | - | `CrmOpportunity:update` |
| DELETE | `/api/v1/crm/opportunities` | query: `ids[]` | - | `CrmOpportunity:delete` |
| PUT | `/api/v1/crm/opportunities/{id}/stage` | body: `{ stage, loseReason?, actualAmount? }` | - | `CrmOpportunity:stage` (赢单 `:win` / 输单 `:lose`) |
| PUT | `/api/v1/crm/opportunities/{id}/assign` | body: `{ userId }` | - | `CrmOpportunity:assign` |

阶段流转规则：进行中阶段(0~3)之间允许相互流转(对应看板拖拽)；`stage=4`(赢单) 时 `actualAmount` 必填，`stage=5`(输单) 时 `loseReason` 必填；赢单/输单为终态，不可再变更阶段，也不可再编辑商机主体信息。

### 4.5 跟进记录 `/api/v1/crm/follow-ups`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/follow-ups` | query: `pageNum, pageSize, targetType, targetId, type, ownerUserId` | 分页 `CrmFollowUp` | `CrmFollowUp:list` |
| GET | `/api/v1/crm/follow-ups/{id}` | path: `id` | `CrmFollowUp` | `CrmFollowUp:retrieve` |
| POST | `/api/v1/crm/follow-ups` | body: `CrmFollowUpInsertOrUpdateForm` | - | `CrmFollowUp:create` |
| PUT | `/api/v1/crm/follow-ups/{id}` | body: `CrmFollowUpInsertOrUpdateForm` | - | `CrmFollowUp:update` |
| DELETE | `/api/v1/crm/follow-ups` | query: `ids[]` | - | `CrmFollowUp:delete` |

写入跟进时后端应同步更新对应对象的 `lastFollowTime` / `nextFollowTime`，并将待处理线索置为「跟进中」。

### 4.6 合同 `/api/v1/crm/contracts`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/contracts` | query: `pageNum, pageSize, name, contractNo, customerId, status, ownerUserId` | 分页 `CrmContract` | `CrmContract:list` |
| GET | `/api/v1/crm/contracts/{id}` | path: `id` | `CrmContract` | `CrmContract:retrieve` |
| POST | `/api/v1/crm/contracts` | body: `CrmContractInsertOrUpdateForm` | - | `CrmContract:create` |
| PUT | `/api/v1/crm/contracts/{id}` | body: `CrmContractInsertOrUpdateForm` | - | `CrmContract:update` |
| DELETE | `/api/v1/crm/contracts` | query: `ids[]` | - | `CrmContract:delete` |
| PUT | `/api/v1/crm/contracts/{id}/submit` | - | - | `CrmContract:audit` |
| PUT | `/api/v1/crm/contracts/{id}/audit` | body: `{ approved, opinion? }` | - | `CrmContract:audit` |
| PUT | `/api/v1/crm/contracts/{id}/terminate` | - | - | `CrmContract:audit` |

### 4.7 回款 `/api/v1/crm/receivables`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/receivables` | query: `pageNum, pageSize, contractId, customerId, status` | 分页 `CrmReceivable` | `CrmReceivable:list` |
| GET | `/api/v1/crm/receivables/{id}` | path: `id` | `CrmReceivable` | `CrmReceivable:retrieve` |
| POST | `/api/v1/crm/receivables` | body: `CrmReceivableInsertOrUpdateForm` | - | `CrmReceivable:create` |
| PUT | `/api/v1/crm/receivables/{id}` | body: `CrmReceivableInsertOrUpdateForm` | - | `CrmReceivable:update` |
| DELETE | `/api/v1/crm/receivables` | query: `ids[]` | - | `CrmReceivable:delete` |
| PUT | `/api/v1/crm/receivables/{id}/confirm` | body: `{ actualAmount, actualDate, paymentMethod, remark? }` | - | `CrmReceivable:confirm` |

确认回款后回款记录 `status=1`，并累加对应合同的 `receivedAmount`；合同全部回款后自动置为「已完成」。超过 `plannedDate` 未回款的记录由后端定时任务置为「已逾期」。

### 4.8 产品 `/api/v1/crm/products`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/products` | query: `pageNum, pageSize, name, code, category, status` | 分页 `CrmProduct` | `CrmProduct:list` |
| GET | `/api/v1/crm/products/all` | - | `CrmProduct[]` (仅上架) | `CrmProduct:list` |
| PUT | `/api/v1/crm/products/{id}/status` | body: `{ status }` | - | `CrmProduct:update` |
| GET | `/api/v1/crm/products/{id}` | path: `id` | `CrmProduct` | `CrmProduct:retrieve` |
| POST | `/api/v1/crm/products` | body: `CrmProductInsertOrUpdateForm` | - | `CrmProduct:create` |
| PUT | `/api/v1/crm/products/{id}` | body: `CrmProductInsertOrUpdateForm` | - | `CrmProduct:update` |
| DELETE | `/api/v1/crm/products` | query: `ids[]` | - | `CrmProduct:delete` |

### 4.9 看板 `/api/v1/crm/dashboard`

| 方法 | 路径 | 入参 | 出参 | 权限码 |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/crm/dashboard/summary` | - | `CrmDashboardSummary` | `CrmDashboard:view` |
| GET | `/api/v1/crm/dashboard/pipeline` | - | `CrmDashboardStageItem[]`: `{ stage, count, amount }` | `CrmDashboard:view` |
| GET | `/api/v1/crm/dashboard/trend` | - | `CrmDashboardTrendItem[]`: `{ month, contractAmount, receivedAmount, newCustomerCount }` (近 6 个月) | `CrmDashboard:view` |
| GET | `/api/v1/crm/dashboard/ranking` | - | `CrmDashboardRankingItem[]`: `{ userId, userName, contractAmount, receivedAmount, opportunityWonCount }` (前 10) | `CrmDashboard:view` |

`CrmDashboardSummary` 字段：`leadCount, leadConversionRate, customerCount, poolCustomerCount, opportunityCount, opportunityAmount, opportunityWonAmount, contractCount, contractAmount, receivablePendingAmount, receivedAmount`。

---

## 5. 权限码清单

前端按钮通过 `hasPermission('<权限码>')` 控制显隐；后端需对每个接口校验对应权限码。权限码作为 `sys_menu` 中的「按钮」节点下发。

| 资源           | 权限码                                                                         |
| -------------- | ------------------------------------------------------------------------------ |
| CrmLead        | `list` `retrieve` `create` `update` `delete` `assign` `convert`                |
| CrmCustomer    | `list` `retrieve` `create` `update` `delete` `assign` `release` `claim` `pool` |
| CrmContact     | `list` `retrieve` `create` `update` `delete`                                   |
| CrmOpportunity | `list` `retrieve` `create` `update` `delete` `assign` `stage` `win` `lose`     |
| CrmFollowUp    | `list` `retrieve` `create` `update` `delete`                                   |
| CrmContract    | `list` `retrieve` `create` `update` `delete` `audit`                           |
| CrmReceivable  | `list` `retrieve` `create` `update` `delete` `confirm`                         |
| CrmProduct     | `list` `retrieve` `create` `update` `delete`                                   |
| CrmDashboard   | `view`                                                                         |

数据权限建议（后端实现）：普通销售仅能查看/操作自己负责的线索、客户、商机、合同；主管可查看本部门；管理员可查看全部。公海客户所有人可读，`claim` 后归属当前用户。

---

## 6. 后台菜单配置（sys_menu）

本项目使用后端菜单模式，需在「系统管理 → 菜单管理」中按下表录入（或使用 SQL 导入）。`组件` 列填写 `src/views/` 下的相对路径（不含扩展名），与前端文件一一对应。

| 层级 | 菜单名称 | 类型 | 路由地址 | 组件 | 权限标识 | 图标 | 排序 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | CRM | 目录 | `/crm` | `LAYOUT` | - | `ant-design:team-outlined` | 100 |
| 2 | 销售看板 | 菜单 | `/crm/dashboard` | `/crm/Dashboard/index` | `CrmDashboard:view` | `ant-design:fund-outlined` | 1 |
| 2 | 线索管理 | 菜单 | `/crm/lead` | `/crm/Lead/index` | `CrmLead:list` | `ant-design:radar-chart-outlined` | 2 |
| 3 | 线索查询 | 按钮 | - | - | `CrmLead:retrieve` | - | 1 |
| 3 | 线索新增 | 按钮 | - | - | `CrmLead:create` | - | 2 |
| 3 | 线索编辑 | 按钮 | - | - | `CrmLead:update` | - | 3 |
| 3 | 线索删除 | 按钮 | - | - | `CrmLead:delete` | - | 4 |
| 3 | 线索分配 | 按钮 | - | - | `CrmLead:assign` | - | 5 |
| 3 | 线索转化 | 按钮 | - | - | `CrmLead:convert` | - | 6 |
| 2 | 客户管理 | 菜单 | `/crm/customer` | `/crm/Customer/index` | `CrmCustomer:list` | `ant-design:contacts-outlined` | 3 |
| 3 | 客户查询 | 按钮 | - | - | `CrmCustomer:retrieve` | - | 1 |
| 3 | 客户新增 | 按钮 | - | - | `CrmCustomer:create` | - | 2 |
| 3 | 客户编辑 | 按钮 | - | - | `CrmCustomer:update` | - | 3 |
| 3 | 客户删除 | 按钮 | - | - | `CrmCustomer:delete` | - | 4 |
| 3 | 客户分配 | 按钮 | - | - | `CrmCustomer:assign` | - | 5 |
| 3 | 放入公海 | 按钮 | - | - | `CrmCustomer:release` | - | 6 |
| 2 | 客户公海 | 菜单 | `/crm/customer/pool` | `/crm/Customer/pool` | `CrmCustomer:pool` | `ant-design:cloud-outlined` | 4 |
| 3 | 领取客户 | 按钮 | - | - | `CrmCustomer:claim` | - | 1 |
| 2 | 联系人管理 | 菜单 | `/crm/contact` | `/crm/Contact/index` | `CrmContact:list` | `ant-design:user-outlined` | 5 |
| 3 | 联系人查询 / 新增 / 编辑 / 删除 | 按钮 | - | - | `CrmContact:retrieve` `create` `update` `delete` | - | 1-4 |
| 2 | 商机管理 | 菜单 | `/crm/opportunity` | `/crm/Opportunity/index` | `CrmOpportunity:list` | `ant-design:opportunity-outlined` | 6 |
| 3 | 商机查询 / 新增 / 编辑 / 删除 | 按钮 | - | - | `CrmOpportunity:retrieve` `create` `update` `delete` | - | 1-4 |
| 3 | 商机分配 / 阶段推进 | 按钮 | - | - | `CrmOpportunity:assign` `stage` | - | 5-6 |
| 3 | 赢单 / 输单 | 按钮 | - | - | `CrmOpportunity:win` `lose` | - | 7-8 |
| 2 | 商机看板 | 菜单 | `/crm/opportunity/kanban` | `/crm/Opportunity/kanban` | `CrmOpportunity:list` | `ant-design:appstore-outlined` | 7 |
| 2 | 跟进记录 | 菜单 | `/crm/follow-up` | `/crm/FollowUp/index` | `CrmFollowUp:list` | `ant-design:message-outlined` | 8 |
| 3 | 跟进查询 / 新增 / 编辑 / 删除 | 按钮 | - | - | `CrmFollowUp:retrieve` `create` `update` `delete` | - | 1-4 |
| 2 | 合同管理 | 菜单 | `/crm/contract` | `/crm/Contract/index` | `CrmContract:list` | `ant-design:file-text-outlined` | 9 |
| 3 | 合同查询 / 新增 / 编辑 / 删除 | 按钮 | - | - | `CrmContract:retrieve` `create` `update` `delete` | - | 1-4 |
| 3 | 提交/审核/终止合同 | 按钮 | - | - | `CrmContract:audit` | - | 5 |
| 2 | 回款管理 | 菜单 | `/crm/receivable` | `/crm/Receivable/index` | `CrmReceivable:list` | `ant-design:money-collect-outlined` | 10 |
| 3 | 回款查询 / 新增 / 编辑 / 删除 | 按钮 | - | - | `CrmReceivable:retrieve` `create` `update` `delete` | - | 1-4 |
| 3 | 确认回款 | 按钮 | - | - | `CrmReceivable:confirm` | - | 5 |
| 2 | 产品管理 | 菜单 | `/crm/product` | `/crm/Product/index` | `CrmProduct:list` | `ant-design:shopping-outlined` | 11 |
| 3 | 产品查询 / 新增 / 编辑 / 删除 | 按钮 | - | - | `CrmProduct:retrieve` `create` `update` `delete` | - | 1-4 |

说明：

- 「菜单」类型节点的 `routeUrl` 对应路由路径；`component` 为 `src/views/` 下的相对路径（如 `/crm/Lead/index` 对应 `src/views/crm/Lead/index.vue`，大小写敏感）。
- 「按钮」类型节点不渲染为菜单，只用于下发权限码。
- 新授予的权限需重新登录后生效。
- 图标必须在 `src/views/crm/constants/crmMenuIcons.ts` 中声明，否则不会被打包。

---

## 7. 前端目录结构

```
src/api/crm/                              # 接口契约层
  CrmLeadApi.ts  CrmCustomerApi.ts  CrmContactApi.ts  CrmOpportunityApi.ts
  CrmFollowUpApi.ts  CrmContractApi.ts  CrmReceivableApi.ts  CrmProductApi.ts  CrmDashboardApi.ts
  model/                                  # 请求/响应类型定义
    crmBaseModel.ts  CrmLeadModel.ts  CrmCustomerModel.ts  CrmContactModel.ts
    CrmOpportunityModel.ts  CrmFollowUpModel.ts  CrmContractModel.ts  CrmReceivableModel.ts
    CrmProductModel.ts  CrmDashboardModel.ts

src/views/crm/
  constants/        crmOptions.ts(枚举与Tag渲染)  crmHelper.ts(金额/日期格式化)  crmMenuIcons.ts(菜单图标声明)
  components/       AssignDrawer.vue(分配负责人)  FollowUpQuickDrawer.vue(快速写跟进)  FollowUpList.vue(跟进记录列表)
  Dashboard/        index.vue
  Lead/             index.vue  data.ts  detail-drawer.vue  update-drawer.vue  convert-drawer.vue
  Customer/         index.vue  pool.vue  data.ts  detail-drawer.vue  update-drawer.vue
  Contact/          index.vue  data.ts  detail-drawer.vue  update-drawer.vue
  Opportunity/      index.vue  kanban.vue  data.ts  detail-drawer.vue  update-drawer.vue  stage-drawer.vue
  FollowUp/         index.vue  data.ts  detail-drawer.vue  update-drawer.vue
  Contract/         index.vue  data.ts  detail-drawer.vue  update-drawer.vue  audit-drawer.vue
  Receivable/       index.vue  data.ts  detail-drawer.vue  update-drawer.vue  confirm-drawer.vue
  Product/          index.vue  data.ts  detail-drawer.vue  update-drawer.vue
```

每个模块遵循项目既有的「四件套」约定：`index.vue`(BasicTable + TableAction) + `data.ts`(columns / queryFormSchema / retrieveDetailFormSchema / insertOrUpdateFormSchema) + `detail-drawer.vue` + `update-drawer.vue`。

---

## 8. 关键业务规则（后端实现建议）

1. **线索转化**：转化后线索锁定（状态=已转化），不可再编辑/转化；`convertedCustomerId` 关联新建或合并的客户。
2. **客户公海**：`release` 清空负责人并标记 `inPool`；`claim` 将负责人设为当前用户。可配置「N 天未跟进自动掉入公海」的定时任务（预留字段 `lastFollowTime`）。
3. **商机阶段**：进行中阶段(0~3)可相互流转(列表「推进阶段」仅向后推进，看板支持拖拽)；赢单需填实际成交金额，输单需填原因；赢单/输单为终态，不可再编辑。
4. **跟进记录联动**：写入跟进后更新目标对象的 `lastFollowTime`/`nextFollowTime`；线索首次跟进自动变为「跟进中」。
5. **合同审核流**：草稿 → 提交审核 → 审核通过(履行中) / 驳回(草稿)；只有「草稿」可编辑/删除。
6. **回款联动**：确认回款累加合同 `receivedAmount`；全部回款后合同自动完成；超期未回款由定时任务置为「已逾期」。
7. **数据权限**：按「本人 / 本部门 / 全部」三级控制列表与详情的可见范围。
