import { z } from 'zod';

const coachMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(2000),
});

export const coachRequestSchema = z.object({
  messages: z.array(coachMessageSchema).min(1).max(8),
}).superRefine(({ messages }, context) => {
  if (messages[messages.length - 1]?.role !== 'user') {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['messages'],
      message: 'The latest message must be from the learner.',
    });
  }

  if (messages.reduce((total, message) => total + message.content.length, 0) > 8000) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['messages'],
      message: 'The conversation is too long.',
    });
  }
});
