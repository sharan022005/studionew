'use server';

import {
  optimizeTransferStrategy,
  type OptimizeTransferStrategyInput,
  type OptimizeTransferStrategyOutput,
} from '@/ai/flows/optimize-transfer-strategy';
import { z } from 'zod';

const formSchema = z.object({
  networkConditions: z
    .string()
    .min(10, 'Please describe network conditions in more detail.'),
  fileSizeMB: z.coerce.number().positive('File size must be positive.'),
  filePriority: z.enum(['high', 'medium', 'low']),
});

export async function getOptimalStrategy(
  input: OptimizeTransferStrategyInput
): Promise<{
  data: OptimizeTransferStrategyOutput | null;
  error: string | null;
}> {
  const validatedFields = formSchema.safeParse(input);

  if (!validatedFields.success) {
    const errorMessages = Object.values(
      validatedFields.error.flatten().fieldErrors
    ).join(' ');
    return {
      data: null,
      error: errorMessages || 'Invalid input.',
    };
  }

  try {
    const result = await optimizeTransferStrategy(validatedFields.data);
    return { data: result, error: null };
  } catch (e) {
    console.error('AI Strategy Optimization Error:', e);
    return {
      data: null,
      error: 'Failed to get optimization strategy. Please try again later.',
    };
  }
}
