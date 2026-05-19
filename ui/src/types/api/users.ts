import { IMembership } from '@/types/api/memberships';

import { IGroup } from './groups';
import { IPermission } from './permissions';

export interface IUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  avatar: string | null;
  is_active: boolean;
  is_seller: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string;
  verified_email: boolean;
  verified_email_at: string | null;
  verified_phone: boolean;
  verified_phone_at: string | null;
  membership: IMembership;
  language_preference: string;
  groups: IGroup[];
  user_permissions: IPermission[];
}
