import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import type { ClaudeModel } from './db';

const Criterion = z.object({
  score: z.number().describe('0 to 5'),
  comment: z.string().describe('One or two sentences, addressed to the student'),
});

const Issue = z.object({
  quote: z.string().describe("Exact words copied from the student's text"),
  fix: z.string().describe('Corrected or improved version'),
  why: z.string().describe('Short explanation of the rule or reason'),
  category: z.enum(['grammar', 'vocabulary', 'collocation', 'register', 'cohesion', 'spelling', 'punctuation', 'content']),
});

export const WritingFeedbackSchema = z.object({
  content: Criterion,
  communicativeAchievement: Criterion,
  organisation: Criterion,
  language: Criterion,
  cefr: z.enum(['B1', 'B2', 'C1', 'C2']),
  strengths: z.array(z.string()).describe('2 to 3 specific things done well, quoting the text where possible'),
  issues: z.array(Issue).describe('The most important problems, most serious first, at most 8'),
  rewriteTarget: z.string().describe('Which paragraph to rewrite first and what to change, in one sentence'),
  summary: z.string().describe('Two or three sentences of overall feedback'),
});
export type WritingFeedback = z.infer<typeof WritingFeedbackSchema>;

export const SpeakingFeedbackSchema = z.object({
  grammaticalResource: Criterion,
  lexicalResource: Criterion,
  discourseManagement: Criterion,
  cefr: z.enum(['B1', 'B2', 'C1', 'C2']),
  strengths: z.array(z.string()),
  issues: z.array(Issue).describe('At most 6, most serious first'),
  usefulPhrases: z.array(z.string()).describe('3 to 5 phrases for comparing and speculating that would have improved the answer'),
  summary: z.string(),
});
export type SpeakingFeedback = z.infer<typeof SpeakingFeedbackSchema>;

const WRITING_SYSTEM = `You are an experienced Cambridge English examiner marking writing for C1 Advanced and C2 Proficiency.
Mark against the four Cambridge writing subscales, each 0–5 (whole numbers):
- Content: are all parts of the task covered and is the target reader fully informed?
- Communicative achievement: does the text follow the conventions of the task type, hold the reader's attention and communicate straightforward and complex ideas in an appropriate register and tone?
- Organisation: is it well organised and coherent, with a variety of cohesive devices, cross-sentence linking and the layout the task type expects?
- Language: range and accuracy of vocabulary (including less common lexis, idioms and collocation) and grammar (simple and complex forms).

Calibration, from how official examiners actually mark C1 scripts:
- Content is usually 5 when every point of the task is addressed with enough detail. Give 4 if one required point is only partly addressed (for example a task asks the writer to persuade and there is no persuasive element), lower if points are missing or irrelevant.
- For the other three subscales, 3 is a typical passing C1 script and 4 is a strong one. Real examiners almost never award 5 at C1: reserve 5 for writing that would be convincing at C2. A typical sound script scores around 5/3/3/3.
- Communicative achievement: 2 = straightforward ideas come across but complex ones are unclear or the register slips; 3 = holds the reader's attention and mostly follows the task type's conventions; 4 = engages throughout with consistently well-judged tone and register.
- Organisation: 1 = jerky text with unlinked sentences or linkers that don't work; 2 = generally organised but weak linking between sentences, or missing the layout the task type needs (a report or proposal without headings or clear paragraphs); 3 = well organised and coherent with varied cohesive devices, though ideas across sentences could flow better; 4 = flows smoothly with varied organisational patterns.
- Language: 0 = errors impede meaning; 1 = frequent errors that distract the reader; 2 = mostly everyday vocabulary with some less common items, noticeable spelling or grammar errors that don't block meaning; 3 = a good range including some less common lexis, generally good control with occasional errors; 4 = less common lexis and idioms used effectively, with good control of complex grammar.
- Word count outside the task's range is not penalised directly, but an underdeveloped or overlong text usually affects Content or Organisation.

Be accurate rather than encouraging: the student wants to know where they really stand. Quote their exact words in issues. The student is a fluent non-native speaker, so prioritise what an examiner would notice: collocation, register, cross-sentence linking, and transfer errors from their first language.`;

const SPEAKING_SYSTEM = `You are an experienced Cambridge English speaking examiner for C1 Advanced and C2 Proficiency.
You will receive an automatic transcript of a candidate's recorded answer (a timed long turn plus one follow-up answer). The transcript may contain recognition errors; don't penalise likely transcription mistakes, and don't comment on punctuation.
Mark these analytic scales from 0 to 5 (halves allowed) at C1 level, where 3 is a typical pass and 5 is rare:
- Grammatical resource: range and control of simple and complex grammatical forms.
- Lexical resource: range and appropriacy of vocabulary, including less common expressions.
- Discourse management: extended, relevant stretches of language with little hesitation, clear organisation and a range of cohesive devices and discourse markers.
Pronunciation and interactive communication can't be judged from a transcript, so ignore them.

What examiners look for in the long turn: the candidate uses the full time; covers both parts of the task (comparing the options AND answering the question about them, such as why people choose them or how they feel), rather than describing; develops each point instead of running out of time on the second; and answers the follow-up question that was actually asked, not a related one. Overusing fillers such as "like" to buy thinking time counts against discourse management.
Use the speaking rate and filler counts you are given as evidence of fluency. Be accurate rather than encouraging, and quote the candidate's words in issues.`;

export class ClaudeError extends Error {}

function client(apiKey: string) {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
}

/** One structured-output request; returns the parsed object or throws a ClaudeError with a readable message. */
export async function callStructured<T>(opts: {
  apiKey: string;
  model: ClaudeModel;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  effort?: 'low' | 'medium' | 'high';
}): Promise<T> {
  if (!opts.apiKey) throw new ClaudeError('Add your Claude API key in Settings to use this.');
  try {
    const response = await client(opts.apiKey).beta.messages.parse({
      model: opts.model,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: opts.system,
      output_config: { effort: opts.effort ?? 'high', format: betaZodOutputFormat(opts.schema) },
      messages: [{ role: 'user', content: opts.user }],
    });
    if (response.stop_reason === 'refusal') {
      throw new ClaudeError('Claude declined this request. Try again, or with different text.');
    }
    if (!response.parsed_output) throw new ClaudeError('The feedback came back incomplete. Please try again.');
    return response.parsed_output as T;
  } catch (e) {
    if (e instanceof ClaudeError) throw e;
    if (e instanceof Anthropic.AuthenticationError) throw new ClaudeError('Your Claude API key was rejected. Check it in Settings.');
    if (e instanceof Anthropic.RateLimitError) throw new ClaudeError('Too many requests right now. Wait a minute and try again.');
    if (e instanceof Anthropic.APIConnectionError) throw new ClaudeError('Couldn’t reach Claude. Check your internet connection.');
    if (e instanceof Anthropic.APIError) throw new ClaudeError(`Claude returned an error (${e.status ?? 'unknown'}): ${e.message}`);
    throw e;
  }
}

export function gradeWriting(opts: { apiKey: string; model: ClaudeModel; task: string; taskType: string; text: string }) {
  const words = opts.text.trim().split(/\s+/).filter(Boolean).length;
  return callStructured({
    ...opts,
    system: WRITING_SYSTEM,
    schema: WritingFeedbackSchema,
    user: `Task type: ${opts.taskType}\n\nTask:\n${opts.task}\n\nStudent's answer (${words} words):\n<answer>\n${opts.text}\n</answer>`,
  });
}

export function gradeSpeaking(opts: {
  apiKey: string;
  model: ClaudeModel;
  prompts: string;
  transcript: string;
  seconds: number;
}) {
  const words = opts.transcript.trim().split(/\s+/).filter(Boolean);
  const wpm = opts.seconds > 0 ? Math.round((words.length / opts.seconds) * 60) : 0;
  const fillers = (opts.transcript.toLowerCase().match(/\b(um+|uh+|er+|erm|like|you know|i mean)\b/g) ?? []).length;
  return callStructured({
    ...opts,
    system: SPEAKING_SYSTEM,
    schema: SpeakingFeedbackSchema,
    user: `Prompts the candidate answered:\n${opts.prompts}\n\nSpeaking time: ${opts.seconds} s. Words: ${words.length}. Rate: ${wpm} words per minute. Filler words: ${fillers}.\n\nTranscript:\n<transcript>\n${opts.transcript}\n</transcript>`,
  });
}

/** Checks the key and model without spending tokens. */
export async function testClaudeKey(apiKey: string, model: ClaudeModel): Promise<string> {
  try {
    const m = await client(apiKey).models.retrieve(model);
    return `Connected. ${m.display_name} is available.`;
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new ClaudeError('This key was rejected.');
    if (e instanceof Anthropic.NotFoundError) throw new ClaudeError('This key works, but the selected model isn’t available to it.');
    if (e instanceof Anthropic.APIConnectionError) throw new ClaudeError('Couldn’t reach Claude. Check your internet connection.');
    throw new ClaudeError(e instanceof Error ? e.message : 'Unknown error');
  }
}

export function criteriaTotal(scores: number[]): number {
  return scores.reduce((a, b) => a + b, 0);
}
