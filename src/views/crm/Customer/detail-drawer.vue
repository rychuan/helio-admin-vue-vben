<template>
  <BasicDrawer v-bind="$attrs" @register="registerDrawer" :title="getTitle" width="70%">
    <Description
      size="large"
      title=""
      :bordered="true"
      :column="3"
      :data="record"
      :schema="retrieveDetailFormSchema"
    />
    <Tabs v-model:activeKey="activeKey">
      <TabPane key="followUp" tab="跟进记录">
        <FollowUpList
          v-if="record.id"
          :targetType="'customer'"
          :targetId="record.id"
          @change="emitSuccess"
        />
      </TabPane>
      <TabPane key="contact" tab="联系人">
        <BasicTable @register="registerContactTable">
          <template #toolbar>
            <a-button
              v-if="hasPermission('CrmContact:create')"
              type="primary"
              @click="handleInsertContact"
            >
              新增联系人
            </a-button>
          </template>
          <template #action="{ record: contactRecord }">
            <TableAction
              :actions="[
                {
                  tooltip: '编辑',
                  show: hasPermission('CrmContact:update'),
                  icon: 'clarity:note-edit-line',
                  onClick: handleUpdateContact.bind(null, contactRecord),
                },
              ]"
            />
          </template>
        </BasicTable>
      </TabPane>
      <TabPane key="opportunity" tab="商机">
        <BasicTable @register="registerOpportunityTable">
          <template #toolbar>
            <a-button
              v-if="hasPermission('CrmOpportunity:create')"
              type="primary"
              @click="handleInsertOpportunity"
            >
              新增商机
            </a-button>
          </template>
        </BasicTable>
      </TabPane>
      <TabPane key="contract" tab="合同">
        <BasicTable @register="registerContractTable">
          <template #toolbar>
            <a-button
              v-if="hasPermission('CrmContract:create')"
              type="primary"
              @click="handleInsertContract"
            >
              新增合同
            </a-button>
          </template>
        </BasicTable>
      </TabPane>
    </Tabs>

    <!--  新增/编辑联系人  -->
    <CrmContactUpdateDrawer @register="registerContactDrawer" @success="reloadContacts" />
    <!--  新增商机  -->
    <CrmOpportunityUpdateDrawer
      @register="registerOpportunityDrawer"
      @success="reloadOpportunities"
    />
    <!--  新增合同  -->
    <CrmContractUpdateDrawer @register="registerContractDrawer" @success="reloadContracts" />
  </BasicDrawer>
</template>
<script lang="ts">
  import { defineComponent, ref, computed } from 'vue';
  import { Tabs } from 'ant-design-vue';
  import { BasicDrawer, useDrawer, useDrawerInner } from '/@/components/Drawer';
  import { BasicTable, TableAction, useTable, BasicColumn } from '/@/components/Table';
  import { Description } from '/@/components/Description';
  import { hasPermission } from '/@/utils/auth';
  import { retrieveDetailFormSchema } from './data';
  import { retrieveCrmCustomerApi } from '/@/api/crm/CrmCustomerApi';
  import { listCrmContactApi } from '/@/api/crm/CrmContactApi';
  import { listCrmOpportunityApi } from '/@/api/crm/CrmOpportunityApi';
  import { listCrmContractApi } from '/@/api/crm/CrmContractApi';
  import {
    CONTRACT_STATUS,
    OPPORTUNITY_STAGE,
    renderOptionTag,
  } from '/@/views/crm/constants/crmOptions';
  import { formatAmount } from '/@/views/crm/constants/crmHelper';
  import FollowUpList from '/@/views/crm/components/FollowUpList.vue';
  import CrmContactUpdateDrawer from '/@/views/crm/Contact/update-drawer.vue';
  import CrmOpportunityUpdateDrawer from '/@/views/crm/Opportunity/update-drawer.vue';
  import CrmContractUpdateDrawer from '/@/views/crm/Contract/update-drawer.vue';

  const contactColumns: BasicColumn[] = [
    { title: '姓名', dataIndex: 'name', width: 120 },
    { title: '职务', dataIndex: 'position', width: 120 },
    { title: '手机', dataIndex: 'phoneNo', width: 130 },
    { title: '邮箱', dataIndex: 'email' },
    {
      title: '主联系人',
      dataIndex: 'isPrimary',
      width: 90,
      customRender: ({ text }) => (text ? '是' : '否'),
    },
  ];

  const opportunityColumns: BasicColumn[] = [
    { title: '商机名称', dataIndex: 'name', width: 180 },
    {
      title: '预计金额',
      dataIndex: 'amount',
      width: 130,
      customRender: ({ text }) => formatAmount(text),
    },
    {
      title: '阶段',
      dataIndex: 'stage',
      width: 110,
      customRender: renderOptionTag(OPPORTUNITY_STAGE),
    },
    { title: '负责人', dataIndex: 'ownerUserName', width: 100 },
    { title: '预计成交日期', dataIndex: 'expectedCloseDate', width: 130 },
  ];

  const contractColumns: BasicColumn[] = [
    { title: '合同名称', dataIndex: 'name', width: 180 },
    { title: '合同编号', dataIndex: 'contractNo', width: 140 },
    {
      title: '合同金额',
      dataIndex: 'amount',
      width: 130,
      customRender: ({ text }) => formatAmount(text),
    },
    {
      title: '已回款',
      dataIndex: 'receivedAmount',
      width: 130,
      customRender: ({ text }) => formatAmount(text),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      customRender: renderOptionTag(CONTRACT_STATUS),
    },
    { title: '签约日期', dataIndex: 'signDate', width: 130 },
  ];

  export default defineComponent({
    name: 'CrmCustomerDetailDrawer',
    components: {
      BasicDrawer,
      Description,
      Tabs,
      TabPane: Tabs.TabPane,
      BasicTable,
      TableAction,
      FollowUpList,
      CrmContactUpdateDrawer,
      CrmOpportunityUpdateDrawer,
      CrmContractUpdateDrawer,
    },
    emits: ['success', 'register'],
    setup(_, { emit }) {
      const record = ref<Recordable>({});
      const activeKey = ref('followUp');

      const getTitle = computed(() =>
        record.value.name ? `客户详情：${record.value.name}` : '客户详情',
      );

      const [registerContactDrawer, { openDrawer: openContactDrawer }] = useDrawer();
      const [registerOpportunityDrawer, { openDrawer: openOpportunityDrawer }] = useDrawer();
      const [registerContractDrawer, { openDrawer: openContractDrawer }] = useDrawer();

      // 关联联系人
      const [registerContactTable, { reload: reloadContacts, setProps: setContactProps }] =
        useTable({
          api: listCrmContactApi,
          columns: contactColumns,
          immediate: false,
          useSearchForm: false,
          showTableSetting: false,
          bordered: true,
          showIndexColumn: false,
          pagination: { pageSize: 5 },
          actionColumn: {
            width: 80,
            title: '操作',
            dataIndex: 'action',
            slots: { customRender: 'action' },
            fixed: undefined,
          },
        });

      // 关联商机
      const [
        registerOpportunityTable,
        { reload: reloadOpportunities, setProps: setOpportunityProps },
      ] = useTable({
        api: listCrmOpportunityApi,
        columns: opportunityColumns,
        immediate: false,
        useSearchForm: false,
        showTableSetting: false,
        bordered: true,
        showIndexColumn: false,
        pagination: { pageSize: 5 },
      });

      // 关联合同
      const [registerContractTable, { reload: reloadContracts, setProps: setContractProps }] =
        useTable({
          api: listCrmContractApi,
          columns: contractColumns,
          immediate: false,
          useSearchForm: false,
          showTableSetting: false,
          bordered: true,
          showIndexColumn: false,
          pagination: { pageSize: 5 },
        });

      const [registerDrawer] = useDrawerInner(async (data) => {
        activeKey.value = 'followUp';
        record.value = await retrieveCrmCustomerApi(data.record.id);
        const customerId = record.value.id;

        setContactProps({ searchInfo: { customerId } });
        setOpportunityProps({ searchInfo: { customerId } });
        setContractProps({ searchInfo: { customerId } });
        reloadContacts();
        reloadOpportunities();
        reloadContracts();
      });

      function emitSuccess() {
        emit('success');
      }

      function handleInsertContact() {
        openContactDrawer(true, {
          isUpdateView: false,
          record: { customerId: record.value.id },
          customerId: record.value.id,
        });
      }

      function handleUpdateContact(contactRecord: Recordable) {
        openContactDrawer(true, {
          isUpdateView: true,
          record: contactRecord,
        });
      }

      function handleInsertOpportunity() {
        openOpportunityDrawer(true, {
          isUpdateView: false,
          record: { customerId: record.value.id },
        });
      }

      function handleInsertContract() {
        openContractDrawer(true, {
          isUpdateView: false,
          record: { customerId: record.value.id },
        });
      }

      return {
        hasPermission,
        registerDrawer,
        record,
        activeKey,
        getTitle,
        retrieveDetailFormSchema,
        registerContactTable,
        registerOpportunityTable,
        registerContractTable,
        registerContactDrawer,
        registerOpportunityDrawer,
        registerContractDrawer,
        emitSuccess,
        reloadContacts,
        reloadOpportunities,
        reloadContracts,
        handleInsertContact,
        handleUpdateContact,
        handleInsertOpportunity,
        handleInsertContract,
      };
    },
  });
</script>
