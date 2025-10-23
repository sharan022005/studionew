'use server';

/**
 * @fileOverview AI-powered network analysis and transfer strategy optimization.
 *
 * - optimizeTransferStrategy - Analyzes network conditions and suggests optimal transfer strategies.
 * - OptimizeTransferStrategyInput - The input type for the optimizeTransferStrategy function.
 * - OptimizeTransferStrategyOutput - The return type for the optimizeTransferStrategy function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const OptimizeTransferStrategyInputSchema = z.object({
  networkConditions: z
    .string()
    .describe('Description of current network conditions (e.g., latency, bandwidth, stability).'),
  fileSizeMB: z.number().describe('The size of the file to be transferred, in megabytes.'),
  filePriority: z
    .enum(['high', 'medium', 'low'])
    .describe('The priority of the file transfer.'),
});
export type OptimizeTransferStrategyInput = z.infer<
  typeof OptimizeTransferStrategyInputSchema
>;

const OptimizeTransferStrategyOutputSchema = z.object({
  suggestedStrategy: z
    .string()
    .describe(
      'The suggested transfer strategy, including chunk size, compression algorithm, and retry settings.'
    ),
  estimatedTransferTimeSeconds: z
    .number()
    .describe('The estimated transfer time in seconds, based on the suggested strategy.'),
  confidenceLevel: z
    .number()
    .describe(
      'A confidence level (0-1) indicating the reliability of the estimated transfer time.'
    ),
});
export type OptimizeTransferStrategyOutput = z.infer<
  typeof OptimizeTransferStrategyOutputSchema
>;

export async function optimizeTransferStrategy(
  input: OptimizeTransferStrategyInput
): Promise<OptimizeTransferStrategyOutput> {
  return optimizeTransferStrategyFlow(input);
}

const prompt = ai.definePrompt({
  name: 'optimizeTransferStrategyPrompt',
  input: {schema: OptimizeTransferStrategyInputSchema},
  output: {schema: OptimizeTransferStrategyOutputSchema},
  prompt: `You are an AI assistant that optimizes file transfer strategies based on network conditions.

Analyze the following network conditions and file transfer requirements to suggest an optimal strategy:

Network Conditions: {{{networkConditions}}}
File Size (MB): {{{fileSizeMB}}}
File Priority: {{{filePriority}}}

Consider factors such as chunk size, compression algorithm (if applicable), and retry settings.
Provide an estimated transfer time and a confidence level for your estimate.

Output a JSON object with the suggested strategy, estimated transfer time (in seconds), and a confidence level (0-1).`,
});

const optimizeTransferStrategyFlow = ai.defineFlow(
  {
    name: 'optimizeTransferStrategyFlow',
    inputSchema: OptimizeTransferStrategyInputSchema,
    outputSchema: OptimizeTransferStrategyOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
