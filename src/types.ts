export type SectionId =
  | 'home'
  | 'learn'
  | 'theory'
  | 'tutor'
  | 'lab'
  | 'practice'
  | 'coding-practice'
  | 'debugger'
  | 'dashboard'
  | 'student'
  | 'admin';

export type LanguageId = 'python' | 'java' | 'cpp' | 'sql';

export type CodingLanguageId = 'python' | 'java' | 'cpp';
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';
export type CodingTopic =
  | 'Arrays'
  | 'Strings'
  | 'Math & Loops'
  | 'Recursion & DP'
  | 'Searching & Sorting';

export interface CodingTestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isSample?: boolean;
}

export interface CodingProblem {
  id: string;
  number: string;
  title: string;
  topic: CodingTopic;
  difficulty: DifficultyLevel;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  sampleExplanation: string;
  hints?: string[];
  starterCode: Record<CodingLanguageId, string>;
  testCases: CodingTestCase[];
}

export interface MistakeExample {
  title: string;
  wrongCode: string;
  rightCode: string;
  reason: string;
}

export interface CodeLineExplanation {
  lines: string;
  explanation: string;
}

export interface TutorialLesson {
  id: string;
  language: LanguageId;
  number: string;
  title: string;
  duration: string;
  summary: string;
  explanation: string[];
  theoryPoints: string[];
  keyPoints: string[];
  code: string;
  codeExplanation: CodeLineExplanation[];
  commonMistakes: MistakeExample[];
}

export interface TheoryTerm {
  term: string;
  definition: string;
}

export interface TheoryTopic {
  id: string;
  language: LanguageId;
  number: string;
  title: string;
  summary: string;
  points: string[];
  keyTerms: TheoryTerm[];
  exampleCode: string;
}

export interface QuizQuestion {
  id: string;
  language: LanguageId;
  topic: string;
  question: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface DailyActivityEntry {
  lessons: number;
  codeRuns: number;
  challenges: number;
  debugs: number;
  quizzes?: number;
}

export interface ProgressState {
  completedLessons: string[];
  lessonCompletedAt: Record<string, string>;
  quizAnswers: Record<string, number>;
  codeRuns: number;
  tutorQuestions: number;
  solvedProblems: string[];
  solvedDebugChallenges: string[];
  dailyActivity: Record<string, DailyActivityEntry>;
  unlockedAchievements: Record<string, string>;
  lastVisitedLanguage: LanguageId;
}

export interface CodeSnippetRecord {
  id: string;
  userId: string;
  title: string;
  language: LanguageId;
  code: string;
  stdin: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortalUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student';
  createdAt: string;
}

export interface SubmissionRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  problemId: string;
  problemTitle: string;
  language: string;
  mode: string;
  code: string;
  verdict: string;
  passedCount: number;
  totalCount: number;
  createdAt: string;
}

export interface ProgressRecord {
  userId: string;
  userName: string;
  userEmail: string | null;
  completedLessons: string[];
  lessonCompletedAt?: Record<string, string>;
  quizAnswers: Record<string, number>;
  codeRuns: number;
  tutorQuestions: number;
  solvedProblems?: string[];
  solvedDebugChallenges?: string[];
  dailyActivity?: Record<string, DailyActivityEntry>;
  unlockedAchievements?: Record<string, string>;
  lastVisitedLanguage: string;
  updatedAt: string;
}

export interface StudentInviteInfo {
  code: string;
  isActive: boolean;
  usesCount: number;
  createdAt: string;
}

export interface AdminOverviewData {
  students: PortalUser[];
  submissions: SubmissionRecord[];
  progressRecords: ProgressRecord[];
  activeInvite: StudentInviteInfo;
  requireInvite: boolean;
}
