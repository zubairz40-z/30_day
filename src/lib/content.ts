export interface Task {
  id: string;
  text: string;
}

export interface ChecklistSection {
  id: 'A' | 'B' | 'C' | 'D';
  title: string;
  subtitle: string;
  time?: string;
  tasks: Task[];
}

const t = (prefix: string, texts: string[]): Task[] =>
  texts.map((text, i) => ({ id: `${prefix}${i + 1}`, text }));

export const CHECKLIST_SECTIONS: ChecklistSection[] = [
  {
    id: 'A',
    title: 'Morning',
    subtitle: 'Start my day',
    time: '10 minutes',
    tasks: t('A', [
      'Read my five daily reminders aloud.',
      'I am not competing with anyone.',
      "Other people's success does not make me inferior.",
      'I cannot control others; I can control myself.',
      'People are allowed to be imperfect.',
      'I will not use words to hurt someone I love.',
    ]),
  },
  {
    id: 'B',
    title: 'During the day',
    subtitle: 'Train my mind',
    time: 'Throughout the day',
    tasks: t('B', [
      'Catch myself whenever I compare myself with someone.',
      'Replace jealousy with appreciation or inspiration.',
      "Do not compare my girlfriend's appearance with other women.",
      'Do not unnecessarily criticise myself or others.',
      'Pause and take 10 breaths when I feel angry.',
      'Take a break rather than shouting, insulting or arguing aggressively.',
      "Respect other people's decisions and independence.",
    ]),
  },
  {
    id: 'C',
    title: 'Relationship',
    subtitle: 'Respect and kindness',
    tasks: t('C', [
      'Zero insults, degrading language or humiliation.',
      "No comments intended to hurt my girlfriend's confidence.",
      'Listen instead of immediately correcting her.',
      'Express concerns without attacking her personality.',
      'Appreciate something positive about her.',
      "Take responsibility if I hurt someone; don't make excuses.",
    ]),
  },
  {
    id: 'D',
    title: 'Myself',
    subtitle: 'Physical and mental wellbeing',
    tasks: t('D', [
      'Walk comfortably for 10–15 minutes.',
      'Eat properly without punishing myself.',
      'Complete one meaningful task for my future.',
      'Write down three things I appreciate about myself.',
    ]),
  },
];

export const REFLECTION_QUESTIONS: Task[] = t('E', [
  'Did I compare myself with anyone today?',
  'What triggered my anger or frustration?',
  'Did I hurt anyone with my words?',
  'How could I have reacted differently?',
  'What did I do well today?',
  'What is one thing I will improve tomorrow?',
]);

export const CHECKBOX_TASK_IDS = CHECKLIST_SECTIONS.flatMap((s) => s.tasks.map((t) => t.id));
export const REFLECTION_IDS = REFLECTION_QUESTIONS.map((q) => q.id);
export const TOTAL_TASKS = CHECKBOX_TASK_IDS.length + REFLECTION_IDS.length; // 29

export interface Phase {
  week: number;
  title: string;
  firstDay: number;
  lastDay: number;
  focus: string[];
}

export const PHASES: Phase[] = [
  {
    week: 1, title: 'Awareness', firstDay: 1, lastDay: 7,
    focus: [
      'Identify every comparison.',
      'Identify what triggers anger.',
      'Start journaling.',
      'Avoid appearance comparisons and insults.',
      'Learn to pause before reacting.',
    ],
  },
  {
    week: 2, title: 'Self-respect', firstDay: 8, lastDay: 14,
    focus: [
      'Stop calling myself a failure.',
      'Write three things I appreciate about myself daily.',
      "Accept other people's imperfections.",
      "Celebrate other people's achievements without judging myself.",
    ],
  },
  {
    week: 3, title: 'Healthy relationships', firstDay: 15, lastDay: 21,
    focus: [
      'Listen without immediately correcting.',
      'Express concerns without insults.',
      "Respect my girlfriend's independence.",
      'Practise appreciation.',
      'Allow disagreements without aggression.',
    ],
  },
  {
    week: 4, title: 'Consistency', firstDay: 22, lastDay: 30,
    focus: [
      'Continue all previous exercises.',
      'Identify common triggers.',
      'Practise handling difficult conversations.',
      'Review my journal.',
      'Identify behaviours that still need professional support.',
    ],
  },
];

export function phaseForDay(day: number): Phase | undefined {
  return PHASES.find((p) => day >= p.firstDay && day <= p.lastDay);
}

/** Day on which each weekly self-assessment becomes due. */
export function assessmentDueDay(week: number): number {
  return week * 7;
}

export const ASSESSMENT_CATEGORIES: Task[] = [
  { id: 'comparisons', text: 'Controlling comparisons' },
  { id: 'selfRespect', text: 'Self-respect' },
  { id: 'anger', text: 'Controlling anger' },
  { id: 'respectGf', text: 'Respecting my girlfriend' },
  { id: 'imperfections', text: 'Accepting imperfections' },
  { id: 'consistency', text: 'Consistency' },
];

export const WEEKLY_REFLECTION_QUESTIONS: Task[] = [
  { id: 'improved', text: 'What improved this week?' },
  { id: 'struggle', text: 'What was my biggest struggle?' },
  { id: 'trigger', text: 'What triggered me most?' },
  { id: 'change', text: 'What behaviour do I need to change?' },
  { id: 'proud', text: 'What am I proud of?' },
];

export const EMERGENCY_REMINDERS = [
  "I don't need to be better than everyone.",
  "I don't need to find faults in everyone.",
  "I don't own or control another person's life.",
  'My anger does not give me permission to hurt someone.',
  "I can choose a different response, even when I'm upset.",
];

export const STOP_STEPS = [
  { letter: 'S', title: 'Stop', text: "Don't immediately respond." },
  { letter: 'T', title: 'Take a breath', text: 'Take 10 slow breaths.' },
  { letter: 'O', title: 'Observe', text: "Identify whether you're feeling jealousy, insecurity, frustration or anger." },
  { letter: 'P', title: 'Proceed mindfully', text: 'Choose a respectful response.' },
];

export const COMPLETION_MESSAGE = 'Today you showed up for yourself. Keep going. Progress over perfection.';
export const COMMITMENT_TEXT =
  'My goal is not to become perfect. My goal is to become safer, kinder, more emotionally responsible and better at handling my feelings.';
