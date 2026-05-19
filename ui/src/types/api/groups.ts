import { IPermission } from './permissions';

export interface IUserGroup {
  id: number;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  avatar: string;
}

export interface IGroups {
  id: number;
  name: string;
  users_count: number;
  creator: number;
  created_at: string;
  updated_at: string;
}

export interface IGroup {
  id: number;
  name: string;
  permissions: IPermission[];
  users: IUserGroup[];
  creator: number;
  created_at: string;
  updated_at: string;
}

export interface IEditGroup {
  name: string;
  permissions: number[];
}
