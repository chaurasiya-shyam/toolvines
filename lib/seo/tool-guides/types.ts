/** Hand-written page text for one tool: how it works, then the questions people ask about it. */
export type ToolGuide = {
  how: string;
  faq: ReadonlyArray<readonly [question: string, answer: string]>;
};

export type ToolGuideMap = Record<string, ToolGuide>;
