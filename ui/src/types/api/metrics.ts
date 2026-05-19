export interface IStage {
  id: number;
  code: string;
  name: string;
  position: number;
  total_count: number;
  within_deadline_count: number;
  outstanding_balance_micros: number;
}

export interface IGroup {
  id: number;
  code: string;
  name: string;
  position: number;
  stages: IStage[];
}

export interface IResponsibleUsers {
  id: number;
  avatar: string | null;
  name: string;
  total_count: number;
  in_last_stage_count: number | null;
}

export interface IMetrics {
  groups: IGroup[];
  responsible_users: IResponsibleUsers[];
  total_count: number;
  in_last_stage_count: number;
}
