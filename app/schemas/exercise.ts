import { z } from 'zod';

// The duration is optional: some exercises, such as Tietoiskut, have no natural
// length. An empty field means "not set"; anything else must be 1-255 minutes.
const durationInput = z.string().refine(
  val => {
    if (val === '') {
      return true;
    }

    const num = parseInt(val, 10);
    return !isNaN(num) && num >= 1 && num <= 255;
  },
  {
    message: 'Duration must be a number between 1 and 255 minutes',
  }
);

// Schema for the form input
export const exerciseFormSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name cannot be longer than 255 characters'),

  description: z
    .string()
    .max(1024, 'Description cannot be longer than 1024 characters')
    .nullable()
    .optional(),

  content: z
    .string()
    .min(1, 'Content is required')
    .max(50000, 'Content cannot be longer than 50,000 characters'),

  youtubeVideo: z
    .string()
    .max(255, 'YouTube video URL cannot be longer than 255 characters')
    .nullable()
    .optional(),

  duration: durationInput,

  exerciseTypeId: z.string().min(1, 'Exercise type is required').uuid('Invalid exercise type'),
});

// Schema for validated data (after transformation)
export const exerciseSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name cannot be longer than 255 characters'),

  description: z
    .string()
    .max(1024, 'Description cannot be longer than 1024 characters')
    .nullable()
    .optional(),

  content: z
    .string()
    .min(1, 'Content is required')
    .max(50000, 'Content cannot be longer than 50,000 characters'),

  youtubeVideo: z
    .string()
    .max(255, 'YouTube video URL cannot be longer than 255 characters')
    .nullable()
    .optional(),

  duration: durationInput.transform(val => (val === '' ? null : parseInt(val, 10))),

  exerciseTypeId: z.string().min(1, 'Exercise type is required').uuid('Invalid exercise type'),
});

export type ExerciseFormData = z.infer<typeof exerciseFormSchema>;
