export type ChoiceView = { order: number[]; letters: string; explanation: string };
export function arrangeChoices(questions: ReadonlyArray<{
  options: string[];
  topicKey?: string;
  answer: number[];
  explanation: string;
}>): ChoiceView[];
