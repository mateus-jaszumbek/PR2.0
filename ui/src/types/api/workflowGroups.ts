type WorkflowModule = 'analysis' | 'contracts';

export interface WorkflowStage {
  id: number;
  name: string;
  position: number;
  description: string;
  deadline_days: number;
  progress_percent: number;
  validations: string | null;
  communications: number[];
  template: number | null;
  module: WorkflowModule;
  group: number;
  company: number;
  creator: number;
  created_at: string;
  updated_at: string;
}

export interface WorkflowGroup {
  id: number;
  name: string;
  position: number;
  template: number | null;
  is_active: boolean;
  module: WorkflowModule;
  company: number;
  creator: number;
  created_at: string;
  updated_at: string;
  stages: WorkflowStage[];
}
