import { WorkflowGroup, WorkflowStage } from '@/types/api/workflowGroups';

export const MOCK_WORKFLOW_STAGE: WorkflowStage = {
  communications: [],
  company: 1,
  created_at: '2021-01-02T00:00:00Z',
  updated_at: '2021-01-02T00:00:00Z',
  creator: 1,
  deadline_days: 7,
  description: 'Stage description',
  group: 1,
  id: 1,
  module: 'analysis',
  name: 'Workflow stage',
  position: 1,
  progress_percent: 50,
  template: null,
  validations: '',
};

export const MOCK_WORKFLOW_GROUP: WorkflowGroup = {
  company: 1,
  created_at: '2021-01-02T00:00:00Z',
  updated_at: '2021-01-02T00:00:00Z',
  creator: 2,
  id: 1,
  is_active: true,
  module: 'analysis',
  name: 'Workflow group',
  position: 1,
  stages: [MOCK_WORKFLOW_STAGE],
  template: null,
};
