import { z } from 'zod';
import { selectedItemKey } from '~/utils/selectedItems';

const selectedItemSchema = z.object({
  sectionId: z.string().min(1, 'Section is required'),
  itemValue: z.string().min(1, 'Category is required'),
  exerciseId: z.string().min(1, 'Exercise is required').optional(),
  exerciseLabel: z.string().optional(),
});

// The session form posts its items as JSON in one field. A section can't hold
// the same exercise twice, or two items without an exercise for the same
// category. The database's unique key can't catch the second case, because
// Postgres treats NULLs as distinct (ADR-0011).
export const practiceSessionItemsSchema = z.object({
  selectedItems: z
    .string()
    .min(1, 'selectedItems is required')
    .transform((value, ctx) => {
      try {
        return JSON.parse(value) as unknown;
      } catch {
        ctx.addIssue({ code: 'custom', message: 'Invalid selectedItems payload' });
        return z.NEVER;
      }
    })
    .pipe(
      z.array(selectedItemSchema).superRefine((items, ctx) => {
        const seen = new Set<string>();
        items.forEach((item, index) => {
          const key = selectedItemKey(item);
          if (seen.has(key)) {
            ctx.addIssue({
              code: 'custom',
              path: [index],
              message: item.exerciseId
                ? 'The same exercise is in a section twice'
                : 'A section has two items without an exercise for the same category',
            });
          }
          seen.add(key);
        });
      })
    ),
});

export type PracticeSessionItemsFormData = z.infer<typeof practiceSessionItemsSchema>;
