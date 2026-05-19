import { z } from 'zod';

const passwordRequirementsCodes = [
  'min_length',
  'uppercase_letter_missing',
  'number_missing',
  'special_char_missing',
] as const;

export type PasswordRequirementCode =
  (typeof passwordRequirementsCodes)[number];

export interface IPasswordRequirements {
  id: number;
  custom_error_code: PasswordRequirementCode;
  achieved: boolean;
}

export function updateRequirements(
  requirements: IPasswordRequirements[],
  zodIssues: z.ZodIssue[],
) {
  return requirements.map((requirement) => ({
    ...requirement,
    achieved: !hasZodError(requirement.custom_error_code, zodIssues),
  }));
}

export function hasZodError(code: string, zodIssues: z.ZodIssue[]) {
  return zodIssues.some(
    (issue) =>
      issue.code === z.ZodIssueCode.custom &&
      issue.params?.custom_code === code,
  );
}

export function generateDefaultRequirements(): IPasswordRequirements[] {
  return passwordRequirementsCodes.map((code, index) => ({
    id: index,
    custom_error_code: code,
    achieved: true,
  }));
}
