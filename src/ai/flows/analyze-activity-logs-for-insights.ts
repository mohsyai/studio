'use server';
/**
 * @fileOverview An AI agent for analyzing activity logs and providing insights.
 *
 * - analyzeActivityLogs - A function that handles the activity log analysis process.
 * - AnalyzeActivityLogsInput - The input type for the analyzeActivityLogs function.
 * - AnalyzeActivityLogsOutput - The return type for the analyzeActivityLogs function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeActivityLogsInputSchema = z.object({
  activityLogs: z
    .string()
    .describe('A detailed log of activities performed by the environmental motivator.'),
});
export type AnalyzeActivityLogsInput = z.infer<typeof AnalyzeActivityLogsInputSchema>;

const AnalyzeActivityLogsOutputSchema = z.object({
  insights: z
    .string()
    .describe(
      'Key insights derived from the activity logs, highlighting impactful initiatives and areas for improvement.'
    ),
});
export type AnalyzeActivityLogsOutput = z.infer<typeof AnalyzeActivityLogsOutputSchema>;

export async function analyzeActivityLogs(input: AnalyzeActivityLogsInput): Promise<AnalyzeActivityLogsOutput> {
  return analyzeActivityLogsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeActivityLogsPrompt',
  input: {schema: AnalyzeActivityLogsInputSchema},
  output: {schema: AnalyzeActivityLogsOutputSchema},
  prompt: `You are an expert in environmental program analysis. Analyze the following activity logs to identify the most impactful initiatives and areas for improvement. Provide actionable insights to optimize program effectiveness.\n\nActivity Logs:\n{{{activityLogs}}}`,
});

const analyzeActivityLogsFlow = ai.defineFlow(
  {
    name: 'analyzeActivityLogsFlow',
    inputSchema: AnalyzeActivityLogsInputSchema,
    outputSchema: AnalyzeActivityLogsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
