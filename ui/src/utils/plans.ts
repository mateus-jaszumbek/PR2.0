import { IPlan } from '@/types/api/plans';
import { IUser } from '@/types/api/users';

export type PlanModule = {
  [K in keyof IPlan]: K extends `is_${infer M}_module_available` ? M : never;
}[keyof IPlan];

export const hasModulePermission = (module: PlanModule, user: IUser | null) => {
  if (!user) return false;

  const activeSubscription = user.membership.company.subscriptions.find(
    ({ is_active }) => is_active,
  );

  if (!activeSubscription) return false;

  return activeSubscription[`is_${module}_module_available`];
};
