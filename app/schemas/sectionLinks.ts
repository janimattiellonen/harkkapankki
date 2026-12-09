import { z } from 'zod';

// The section editor posts the ids of the ticked categories. A category
// covered by a ticked ancestor is disabled in the form, so it isn't posted.
export const sectionLinksSchema = z.object({
  categoryIds: z.array(z.string().min(1, 'Category is required')),
});

export type SectionLinksFormData = z.infer<typeof sectionLinksSchema>;
