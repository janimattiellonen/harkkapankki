import { z } from 'zod';

// The category editor's form (ADR-0011). The Finnish name is required; the
// English name is optional, and without it the Finnish name is shown.
export const exerciseTypeSchema = z.object({
  nameFi: z
    .string()
    .trim()
    .min(1, 'Finnish name is required')
    .max(255, 'Name cannot be longer than 255 characters'),
  nameEn: z
    .string()
    .trim()
    .max(255, 'Name cannot be longer than 255 characters')
    .optional()
    .transform(value => value || undefined),
  // An empty value means a top-level category
  parentId: z
    .string()
    .optional()
    .transform(value => value || null),
});

export type ExerciseTypeFormData = z.infer<typeof exerciseTypeSchema>;
