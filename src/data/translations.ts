export type UiLanguage = 'en' | 'hi';

export interface AppTranslations {
  brand: string;
  nav: {
    home: string;
    learn: string;
    theory: string;
    tutor: string;
    lab: string;
    practice: string;
    codingPractice: string;
    debugger: string;
    student: string;
    dashboard: string;
    adminSignIn: string;
    admin: string;
    signOut: string;
    lightMode: string;
    darkMode: string;
    switchToLight: string;
    switchToDark: string;
    switchLanguageAria: string;
    backToHome: string;
  };
  footer: {
    tagline: string;
    tutorials: string;
    theory: string;
    tutor: string;
    lab: string;
    practice: string;
    student: string;
    adminLogin: string;
  };
  home: {
    eyebrow: string;
    title: string;
    subtitle: string;
    startLearning: string;
    readTheory: string;
    fallbackTitle: string;
    fallbackDesc: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
    tracksTitle: string;
    tracksSubtitle: string;
    viewFullProgress: string;
    lessonsUnit: string;
    trackProgress: string;
    openTrack: string;
    continueLearning: string;
    nextLessonLabel: string;
  };
  learn: {
    title: string;
    subtitlePrefix: string;
    completedCount: string;
    curriculumSuffix: string;
    lessonLabel: string;
    completed: string;
    markComplete: string;
    tabOverview: string;
    tabExplanation: string;
    tabMistakes: string;
    theoryPoints: string;
    syntaxChecklist: string;
    walkthroughNote: string;
    mistakesNote: string;
    avoidMistake: string;
    writeInstead: string;
    exampleCode: string;
    copyCode: string;
    copied: string;
    tryInCodeLab: string;
    lessonCompletedToast: string;
    lessonUnmarkedToast: string;
    copiedToast: string;
  };
  theory: {
    title: string;
    subtitle: string;
    topicsSuffix: string;
    topicLabel: string;
    theorySuffix: string;
    corePoints: string;
    keyTerms: string;
    conceptExample: string;
    copyCode: string;
    copied: string;
    askAiTutor: string;
    tryInCodeLab: string;
    copiedToast: string;
  };
  tutor: {
    title: string;
    subtitle: string;
    generalOption: string;
    newChat: string;
    welcomeMsg: string;
    you: string;
    aiTutor: string;
    thinking: string;
    openInCodeLab: string;
    copyCode: string;
    copyReply: string;
    copied: string;
    followUpLabel: string;
    followUpPrompts: string[];
    snippetAttached: string;
    linesUnit: string;
    placeholder: string;
    send: string;
    starterPrompts: string[];
  };
  lab: {
    title: string;
    subtitle: string;
    languageLabel: string;
    samplesLabel: string;
    selectSample: string;
    starter: string;
    reset: string;
    saveCode: string;
    loadCode: string;
    savedSnippetsTitle: string;
    snippetTitlePlaceholder: string;
    saveNow: string;
    noSavedSnippets: string;
    loadBtn: string;
    deleteBtn: string;
    savedToast: string;
    loadedToast: string;
    deletedToast: string;
    askAiTutor: string;
    runAndExplain: string;
    analyzing: string;
    paste: string;
    copy: string;
    copied: string;
    clear: string;
    placeholder: string;
    stdinLabel: string;
    stdinPlaceholder: string;
    tabOutput: string;
    tabMistakes: string;
    tabExplanation: string;
    tabTheory: string;
    errorFound: string;
    compileErrorLabel: string;
    runtimeErrorLabel: string;
    timeoutErrorLabel: string;
    ranCleanly: string;
    engineLabel: string;
    requestFailed: string;
    emptyTitle: string;
    emptyDesc: string;
    noStdout: string;
    summary: string;
    noMistakes: string;
    fixLabel: string;
    theoryPointsTitle: string;
    tip: string;
    resetToast: string;
    copiedToast: string;
    runSuccessToast: string;
    clearedToast: string;
  };
  practice: {
    title: string;
    subtitlePrefix: string;
    correctLabel: string;
    answeredLabel: string;
    allTopics: string;
    questionOf: string;
    ofWord: string;
    retrySet: string;
    correctBadge: string;
    incorrectBadge: string;
    correctAnswer: string;
    notQuite: string;
    previous: string;
    nextQuestion: string;
  };
  codingPractice: {
    title: string;
    subtitlePrefix: string;
    solvedLabel: string;
    topicLabel: string;
    allTopics: string;
    allDifficulties: string;
    problemsHeading: string;
    selectQuestionHint: string;
    noMatch: string;
    solvedBadge: string;
    problemPrefix: string;
    inputFormat: string;
    outputFormat: string;
    constraints: string;
    sampleInput: string;
    sampleOutput: string;
    exampleNote: string;
    reset: string;
    copy: string;
    copied: string;
    editorPlaceholder: string;
    stdinHint: string;
    runCode: string;
    running: string;
    submitCode: string;
    submitting: string;
    outputTitle: string;
    testCasesPassed: string;
    emptyTitle: string;
    emptyDesc: string;
    compileError: string;
    acceptedSubmit: string;
    acceptedSample: string;
    hiddenCaseNote: string;
    inputCol: string;
    expectedCol: string;
    yourOutputCol: string;
    stderrLabel: string;
    hintsTitle: string;
    showHint: string;
    nextHint: string;
    hintPrefix: string;
    acceptedToast: string;
    wrongAnswerToast: string;
    resetToast: string;
    copiedToast: string;
  };
  debugger: {
    title: string;
    subtitle: string;
    sampleBug: string;
    debugCode: string;
    debugging: string;
    paste: string;
    copy: string;
    copied: string;
    clear: string;
    placeholder: string;
    inspectingPrefix: string;
    inspectingSuffix: string;
    emptyTitle: string;
    emptyDesc: string;
    issueSingle: string;
    issuePlural: string;
    detectedSuffix: string;
    issuesDetected: string;
    noErrors: string;
    errorBreakdown: string;
    whyOccurred: string;
    suggestedCode: string;
    applyFix: string;
    copyCorrected: string;
    copiedCorrected: string;
    howFixWorks: string;
    tip: string;
    catSyntax: string;
    catLogical: string;
    catRuntime: string;
    fixAppliedToast: string;
    copiedFixToast: string;
    debugCleanToast: string;
    debugIssuesToast: string;
    challengesHeading: string;
    challengeSolvedBadge: string;
    challengeSolvedToast: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    resetProgress: string;
    confirmReset: string;
    cancel: string;
    backToHome: string;
  signedInAdmin: string;
    signedInStudent: string;
    portalAccess: string;
    adminDescSuffix: string;
    studentDescSuffix: string;
    guestAccessDesc: string;
    openAdminPanel: string;
    signOut: string;
    adminSignIn: string;
    studentPanel: string;
    studentOut: string;
    studentPanelSignIn: string;
    lessonsCompleted: string;
    curriculumPctSuffix: string;
    quizAccuracy: string;
    correctOutOf: string;
    answeredSuffix: string;
    codeLabRuns: string;
    programsTested: string;
    tutorQuestions: string;
    questionsAsked: string;
    nextStepEyebrow: string;
    allDoneTitle: string;
    continueLesson: string;
    reviewLessons: string;
    openPractice: string;
    progressByLang: string;
    trackComplete: string;
    tutorialsLabel: string;
    quizScoreLabel: string;
    correctUnit: string;
    studyPrefix: string;
    achievementsTitle: string;
    achievementsSubtitle: string;
    badgesEarnedLabel: string;
    achievementHistoryTitle: string;
    noAchievementsYet: string;
    unlockedOnLabel: string;
    unlockedLabel: string;
    lockedLabel: string;
    resetToast: string;
  };
  student: {
    portalLabel: string;
    signInTitle: string;
    signUpTitle: string;
    authSubtitle: string;
    loginTab: string;
    signUpTab: string;
    inviteVerified: string;
    fullName: string;
    fullNamePlaceholder: string;
    inviteLabel: string;
    inviteRequired: string;
    invitePlaceholder: string;
    emailLabel: string;
    passwordLabel: string;
    passwordPlaceholderSignup: string;
    passwordPlaceholderLogin: string;
    creatingAccount: string;
    signingIn: string;
    createAccountBtn: string;
    signInBtn: string;
    panelLabel: string;
    joinedLabel: string;
    refresh: string;
    solveProblems: string;
    signOut: string;
    codingAttempts: string;
    runsRecorded: string;
    acceptedSolutions: string;
    passedAll: string;
    quizAccuracy: string;
    correctAnswers: string;
    lessonsCompleted: string;
    codeLabRunsLabel: string;
    codingChallengesLabel: string;
    debugChallengesLabel: string;
    overallProgressTitle: string;
    overallCurriculumLabel: string;
    continueLearningBtn: string;
    topicsInProgressTitle: string;
    noTopicsInProgress: string;
    recentlyCompletedTitle: string;
    completedLessonsTitle: string;
    noCompletedLessons: string;
    startFirstLesson: string;
    reviewLesson: string;
    weeklyActivityTitle: string;
    weeklyActivitySubtitle: string;
    activityCountUnit: string;
    milestoneReachedTitle: string;
    dismissLabel: string;
    achievementsTitle: string;
    badgesEarnedCounter: string;
    achievementHistoryTitle: string;
    noAchievementHistory: string;
    savedExercisesTitle: string;
    noSavedExercises: string;
    solvedBadge: string;
    copyCode: string;
    copiedCode: string;
    resultsHeading: string;
    resultsSubheadingPrefix: string;
    loadingResults: string;
    noSubmissions: string;
    goToCodingPractice: string;
    tryPracticeQuiz: string;
    colQuestion: string;
    colLanguage: string;
    colMode: string;
    colVerdict: string;
    colScore: string;
    colSubmitted: string;
    colCode: string;
    view: string;
    hide: string;
  };
  admin: {
    accessLabel: string;
    signInTitle: string;
    createAdminTitle: string;
    signInSubtitle: string;
    createAdminSubtitle: string;
    checkingStatus: string;
    singleAdminPolicy: string;
    alreadyRegisteredNote: string;
    adminNameLabel: string;
    adminNamePlaceholder: string;
    adminEmailLabel: string;
    passwordLabel: string;
    passwordPlaceholderSignup: string;
    passwordPlaceholderLogin: string;
    creatingAdmin: string;
    signingIn: string;
    createAdminBtn: string;
    signInBtn: string;
    switchToLogin: string;
    switchToSignup: string;
    panelLabel: string;
    dashboardTitle: string;
    signedInAs: string;
    refreshData: string;
    signOut: string;
    shareLinkEyebrow: string;
    shareLinkTitle: string;
    shareLinkDesc: string;
    usedLabel: string;
    timesLabel: string;
    copyLink: string;
    linkCopied: string;
    generateNewLink: string;
    requireInviteLabel: string;
    registeredStudents: string;
    studentAccountsDesc: string;
    totalAttempts: string;
    codingRunsDesc: string;
    acceptedSolutions: string;
    acceptanceRateSuffix: string;
    noSubmissionsYet: string;
    activeLearners: string;
    trackedProfilesDesc: string;
    tabResults: string;
    tabStudents: string;
    tabProgress: string;
    searchPlaceholder: string;
    loadingRecords: string;
    noMatchingAttempts: string;
    noStudentsFound: string;
    noProgressFound: string;
    colStudent: string;
    colQuestion: string;
    colLanguage: string;
    colMode: string;
    colVerdict: string;
    colScore: string;
    colAttemptedAt: string;
    colSolution: string;
    viewCode: string;
    hideCode: string;
    colStudentName: string;
    colEmail: string;
    colUserId: string;
    colAttempts: string;
    colAccepted: string;
    colMcqAnswered: string;
    colLessonsDone: string;
    colJoined: string;
    colLearner: string;
    colMcqScore: string;
    colCodeLabRuns: string;
    colTutorQuestions: string;
    colLastTrack: string;
    colUpdated: string;
    answeredSuffix: string;
  };
}

export const TRANSLATIONS: Record<UiLanguage, AppTranslations> = {
  en: {
    brand: 'Smart AI Coding Tutor',
    nav: {
      home: 'Home',
      learn: 'Learn Coding',
      theory: 'Theory',
      tutor: 'AI Tutor',
      lab: 'Code Lab',
      practice: 'Practice',
      codingPractice: 'Coding Practice',
      debugger: 'Code Debugger',
      student: 'Student Panel',
      dashboard: 'Dashboard',
      adminSignIn: 'Admin Sign In',
      admin: 'Admin',
      signOut: 'Sign Out',
      lightMode: 'Light',
      darkMode: 'Dark',
      switchToLight: 'Switch to Light theme',
      switchToDark: 'Switch to Dark theme',
      switchLanguageAria: 'Switch language between English and Hindi',
      backToHome: 'Back to Home',
    },
    footer: {
      tagline: 'Smart AI Coding Tutor · Beginner Programming in Python, Java, C++ & SQL',
      tutorials: 'Tutorials',
      theory: 'Theory',
      tutor: 'AI Tutor',
      lab: 'Code Lab',
      practice: 'Practice',
      student: 'Student Panel',
      adminLogin: 'Admin Login',
    },
    home: {
      eyebrow: 'Beginner Programming Platform · Python, Java, C++ & SQL',
      title: 'Learn to code step by step with your own AI Tutor',
      subtitle:
        'Build strong programming fundamentals from day one. Follow structured tutorials, explore language theory, test snippets in the Code Lab, ask questions anytime, and track every milestone.',
      startLearning: 'Start Learning',
      readTheory: 'Read Theory',
      fallbackTitle: 'Interactive Python, Java, C++ & SQL Studio',
      fallbackDesc:
        'Guided lessons, clear theory, live code evaluation, and instant AI explanations.',
      step1Title: '01. Tutorials & Theory',
      step1Desc:
        'Short lessons, theory notes, and common mistakes for Python, Java, C++, and SQL.',
      step2Title: '02. Run in Code Lab',
      step2Desc:
        'Paste or write code and inspect output, mistakes, and line-by-line explanations.',
      step3Title: '03. Ask the AI Tutor',
      step3Desc: 'Get beginner-friendly answers and step-by-step debugging guidance.',
      step4Title: '04. Practice Quizzes',
      step4Desc: 'Check your understanding with bite-sized questions and explanations.',
      tracksTitle: 'Choose a Language Track',
      tracksSubtitle:
        'Start with Python for readability, Java for structure, C++ for systems, or SQL for databases.',
      viewFullProgress: 'View full progress',
      lessonsUnit: 'lessons',
      trackProgress: 'Track progress',
      openTrack: 'Open',
      continueLearning: 'Continue Learning',
      nextLessonLabel: 'Next:',
    },
    learn: {
      title: 'Learn Coding',
      subtitlePrefix: 'Step-by-step beginner lessons for',
      completedCount: 'completed',
      curriculumSuffix: 'Curriculum',
      lessonLabel: 'Lesson',
      completed: 'Completed',
      markComplete: 'Mark Complete',
      tabOverview: 'Theory & Example',
      tabExplanation: 'Code Explanation',
      tabMistakes: 'Common Mistakes',
      theoryPoints: 'Theory Points',
      syntaxChecklist: 'Quick Syntax Checklist',
      walkthroughNote:
        'Walk through the example below step by step to see how every line works.',
      mistakesNote:
        'Spot these frequent beginner mistakes visually before they slow you down.',
      avoidMistake: 'Avoid This Mistake',
      writeInstead: 'Write This Instead',
      exampleCode: 'Example Code',
      copyCode: 'Copy Code',
      copied: 'Copied',
      tryInCodeLab: 'Try in Code Lab',
      lessonCompletedToast: 'Lesson marked complete!',
      lessonUnmarkedToast: 'Lesson unmarked.',
      copiedToast: 'Example code copied to clipboard.',
    },
    theory: {
      title: 'Programming Theory',
      subtitle:
        'Core concepts, mental models, and key terminology for Python, Java, C++, and SQL.',
      topicsSuffix: 'Theory Topics',
      topicLabel: 'Topic',
      theorySuffix: 'Theory',
      corePoints: 'Core Theory Points',
      keyTerms: 'Key Terms',
      conceptExample: 'Concept Example',
      copyCode: 'Copy Code',
      copied: 'Copied',
      askAiTutor: 'Ask AI Tutor',
      tryInCodeLab: 'Try in Code Lab',
      copiedToast: 'Concept code copied to clipboard.',
    },
    tutor: {
      title: 'AI Tutor',
      subtitle:
        'Ask coding questions in plain English and test examples directly in the Code Lab.',
      generalOption: 'General',
      newChat: 'New Chat',
      welcomeMsg:
        'Hello! I am your Smart AI Coding Tutor. Ask me anything about Python, Java, or C++—whether you are stuck on a concept, want a simple example, or need help fixing an error.',
      you: 'You',
      aiTutor: 'AI Tutor',
      thinking: 'AI Tutor is typing...',
      openInCodeLab: 'Open in Code Lab',
      copyCode: 'Copy Code',
      copyReply: 'Copy Reply',
      copied: 'Copied',
      followUpLabel: 'Suggested follow-ups:',
      followUpPrompts: [
        'Give me a small practice exercise on this',
        'What is the most common mistake beginners make here?',
        'Explain this line by line in simpler words',
      ],
      snippetAttached: 'Code Lab snippet attached',
      linesUnit: 'lines',
      placeholder:
        'Ask a question about Python, Java, C++, SQL, or paste code to debug...',
      send: 'Send',
      starterPrompts: [
        'Explain what a variable is using a real-world example.',
        'How does a Python for loop work?',
        'Why does Java need public static void main?',
        'What does std::cout do in C++?',
        'How do SELECT and WHERE work in SQL?',
      ],
    },
    lab: {
      title: 'Live Coding Playground',
      subtitle:
        'Write, compile, and run real Java, Python, C++, and SQL programs with custom stdin and saved snippets.',
      languageLabel: 'Language',
      samplesLabel: 'Sample Programs',
      selectSample: 'Load sample...',
      starter: 'Reset Code',
      reset: 'Reset Code',
      saveCode: 'Save Code',
      loadCode: 'Load Code',
      savedSnippetsTitle: 'Saved Code Snippets',
      snippetTitlePlaceholder: 'Snippet name (e.g. Java Scanner Sum)',
      saveNow: 'Save',
      noSavedSnippets: 'No saved snippets yet. Write code and click Save Code to store it.',
      loadBtn: 'Load',
      deleteBtn: 'Delete',
      savedToast: 'Code snippet saved!',
      loadedToast: 'Snippet loaded into editor.',
      deletedToast: 'Snippet removed.',
      askAiTutor: 'Ask AI Tutor',
      runAndExplain: 'Run Code',
      analyzing: 'Executing...',
      paste: 'Paste',
      copy: 'Copy Code',
      copied: 'Copied',
      clear: 'Clear Editor',
      placeholder: 'Write or paste your code here (Ctrl+V / Cmd+V)...',
      stdinLabel: 'Custom Input (stdin)',
      stdinPlaceholder: 'Enter standard input here (one value or line per read)...',
      tabOutput: 'Output Console',
      tabMistakes: 'Mistakes',
      tabExplanation: 'Explanation',
      tabTheory: 'Theory',
      errorFound: 'Execution Error',
      compileErrorLabel: 'Compilation Error',
      runtimeErrorLabel: 'Runtime Error',
      timeoutErrorLabel: 'Time Limit Exceeded',
      ranCleanly: 'Executed Successfully',
      engineLabel: 'Runtime',
      requestFailed: 'Execution Request Failed',
      emptyTitle: 'Write code or choose a sample, then click Run Code',
      emptyDesc:
        'Your code compiles and runs on the backend runtime and prints real stdout, stderr, and execution timing here.',
      noStdout: '(Program finished with no output)',
      summary: 'Execution Details',
      noMistakes: 'No compilation or runtime errors.',
      fixLabel: 'Fix:',
      theoryPointsTitle: 'Theory Points',
      tip: 'Tip: Use Custom Input (stdin) when your program reads input via Scanner, input(), or std::cin.',
      resetToast: 'Editor reset to default starter program.',
      copiedToast: 'Code copied to clipboard.',
      runSuccessToast: 'Program executed successfully!',
      clearedToast: 'Editor cleared.',
    },
    practice: {
      title: 'Practice Quizzes',
      subtitlePrefix: 'Test your beginner coding knowledge',
      correctLabel: 'correct',
      answeredLabel: 'answered',
      allTopics: 'All Topics',
      questionOf: 'Question',
      ofWord: 'of',
      retrySet: 'Retry Set',
      correctBadge: 'Correct',
      incorrectBadge: 'Incorrect',
      correctAnswer: 'Correct Answer',
      notQuite: 'Not quite — here is why:',
      previous: 'Previous',
      nextQuestion: 'Next Question',
    },
    codingPractice: {
      title: 'Coding Practice',
      subtitlePrefix: 'Solve real programming challenges in Python, Java, or C++',
      solvedLabel: 'solved',
      topicLabel: 'Topic',
      allTopics: 'All Topics',
      allDifficulties: 'All',
      problemsHeading: 'Problems',
      selectQuestionHint: 'Select a question to solve',
      noMatch:
        'No questions match the selected topic and difficulty. Try changing the filters above.',
      solvedBadge: 'Solved',
      problemPrefix: 'Problem',
      inputFormat: 'Input Format',
      outputFormat: 'Output Format',
      constraints: 'Constraints',
      sampleInput: 'Sample Input',
      sampleOutput: 'Sample Output',
      exampleNote: 'Example Note:',
      reset: 'Reset',
      copy: 'Copy',
      copied: 'Copied',
      editorPlaceholder: 'Write your solution code here...',
      stdinHint:
        'Reads from standard input (stdin) and compares stdout against test cases.',
      runCode: 'Run Code',
      running: 'Running...',
      submitCode: 'Submit Code',
      submitting: 'Submitting...',
      outputTitle: 'Output & Test Results',
      testCasesPassed: 'test cases passed',
      emptyTitle: 'Write your solution above and click Run Code or Submit Code.',
      emptyDesc:
        'Run Code tests sample inputs; Submit Code evaluates all sample and hidden test cases.',
      compileError: 'Compilation Error',
      acceptedSubmit: 'Accepted — All test cases passed!',
      acceptedSample: 'Accepted on sample test cases — Ready to submit!',
      hiddenCaseNote: 'Hidden test case details are kept private. Status:',
      inputCol: 'Input',
      expectedCol: 'Expected Output',
      yourOutputCol: 'Your Output',
      stderrLabel: 'Runtime Error / stderr',
      hintsTitle: 'Hints',
      showHint: 'Show Hint',
      nextHint: 'Next Hint',
      hintPrefix: 'Hint',
      acceptedToast: 'Accepted! All test cases passed.',
      wrongAnswerToast: 'Some test cases did not pass yet. Check the output details.',
      resetToast: 'Editor reset to starter code.',
      copiedToast: 'Solution code copied to clipboard.',
    },
    debugger: {
      title: 'Code Debugger',
      subtitle:
        'Find syntax and logical errors in Java, Python, C++, or SQL with simple explanations and corrected code.',
      sampleBug: 'Sample Bug',
      debugCode: 'Debug Code',
      debugging: 'Debugging...',
      paste: 'Paste',
      copy: 'Copy',
      copied: 'Copied',
      clear: 'Clear',
      placeholder:
        'Write or paste your code here to check for syntax and logical errors...',
      inspectingPrefix: 'Inspecting your',
      inspectingSuffix: 'code for syntax and logical errors...',
      emptyTitle: 'Write or paste code, then click Debug Code',
      emptyDesc:
        'AI analysis will detect syntax and logical bugs, show line numbers, explain why each error occurred, and give you copyable corrected code.',
      issueSingle: 'Issue',
      issuePlural: 'Issues',
      detectedSuffix: 'Detected',
      issuesDetected: 'Issues Detected',
      noErrors: 'No Errors Detected',
      errorBreakdown: 'Error Breakdown',
      whyOccurred: 'Why it occurred:',
      suggestedCode: 'Suggested Corrected Code',
      applyFix: 'Apply to Editor',
      copyCorrected: 'Copy Corrected Code',
      copiedCorrected: 'Copied Corrected Code',
      howFixWorks: 'How the Correction Works',
      tip: 'Tip: Click Sample Bug to test a language example, or paste your own code to debug.',
      catSyntax: 'Syntax Error',
      catLogical: 'Logical Error',
      catRuntime: 'Runtime Risk',
      fixAppliedToast: 'Corrected code applied to the editor.',
      copiedFixToast: 'Corrected code copied to clipboard.',
      debugCleanToast: 'No errors detected in your code.',
      debugIssuesToast: 'Debug analysis ready — review the error breakdown.',
      challengesHeading: 'Debugging Challenges',
      challengeSolvedBadge: 'Fixed',
      challengeSolvedToast: 'Debugging challenge solved!',
    },
    dashboard: {
      title: 'Learning Dashboard',
      subtitle:
        'Track your lessons, quiz accuracy, Code Lab experiments, and AI Tutor questions.',
      resetProgress: 'Reset Progress',
      confirmReset: 'Confirm Reset',
      cancel: 'Cancel',
      backToHome: 'Back to Home',
      signedInAdmin: 'Signed in as Admin',
      signedInStudent: 'Signed in as Student',
      portalAccess: 'Portal Access',
      adminDescSuffix: 'Full administrator access active.',
      studentDescSuffix:
        'Your coding submissions and progress sync to your student account.',
      guestAccessDesc:
        'Only the Administrator can sign in via Admin Sign In. Students sign in via the Student Panel below or an Admin-shared link.',
      openAdminPanel: 'Open Admin Panel',
      signOut: 'Sign Out',
      adminSignIn: 'Admin Sign In',
      studentPanel: 'Student Panel',
      studentOut: 'Student Out',
      studentPanelSignIn: 'Student Panel Sign In',
      lessonsCompleted: 'Lessons Completed',
      curriculumPctSuffix: 'of beginner curriculum',
      quizAccuracy: 'Quiz Accuracy',
      correctOutOf: 'correct out of',
      answeredSuffix: 'answered',
      codeLabRuns: 'Code Lab Runs',
      programsTested: 'Programs tested in editor',
      tutorQuestions: 'AI Tutor Questions',
      questionsAsked: 'Questions asked to mentor',
      nextStepEyebrow: 'Recommended Next Step',
      allDoneTitle:
        'You finished all beginner lessons! Try a Practice Quiz or experiment in Code Lab.',
      continueLesson: 'Continue Lesson',
      reviewLessons: 'Review Lessons',
      openPractice: 'Open Practice',
      progressByLang: 'Progress by Language',
      trackComplete: 'Track Complete',
      tutorialsLabel: 'Tutorials',
      quizScoreLabel: 'Quiz score',
      correctUnit: 'correct',
      studyPrefix: 'Study',
      achievementsTitle: 'Achievement Badges',
      achievementsSubtitle: 'Earned automatically from your real lessons, quizzes, and coding runs.',
      badgesEarnedLabel: 'Badges earned',
      achievementHistoryTitle: 'Achievement History',
      noAchievementsYet: 'Complete lessons, code runs, or debugging challenges to earn your first badge.',
      unlockedOnLabel: 'Unlocked',
      unlockedLabel: 'Unlocked',
      lockedLabel: 'In progress',
      resetToast: 'Learning progress has been reset.',
    },
    student: {
      portalLabel: 'Student Portal',
      signInTitle: 'Student Sign In',
      signUpTitle: 'Create Student Account',
      authSubtitle:
        'Sign in with your student account to track your coding practice submissions, quiz scores, and lesson progress.',
      loginTab: 'Student Login',
      signUpTab: 'Student Sign Up',
      inviteVerified: 'Admin invite link verified. Sign up or sign in below.',
      fullName: 'Full Name',
      fullNamePlaceholder: 'Enter your full name',
      inviteLabel: 'Admin Invite Link or Code',
      inviteRequired: '(Required)',
      invitePlaceholder: 'Paste invite link or code shared by Admin',
      emailLabel: 'Student Email',
      passwordLabel: 'Password',
      passwordPlaceholderSignup: 'At least 6 characters',
      passwordPlaceholderLogin: 'Enter your password',
      creatingAccount: 'Creating Account...',
      signingIn: 'Signing In...',
      createAccountBtn: 'Create Student Account',
      signInBtn: 'Sign In to Student Panel',
      panelLabel: 'Student Panel',
      joinedLabel: 'Joined',
      refresh: 'Refresh',
      solveProblems: 'Solve Problems',
      signOut: 'Sign Out',
      codingAttempts: 'Coding Attempts',
      runsRecorded: 'Runs & submissions recorded',
      acceptedSolutions: 'Accepted Solutions',
      passedAll: 'Passed all evaluated cases',
      quizAccuracy: 'MCQ Quiz Accuracy',
      correctAnswers: 'correct answers',
      lessonsCompleted: 'Lessons Completed',
      codeLabRunsLabel: 'Code Lab runs:',
      codingChallengesLabel: 'Coding challenges solved:',
      debugChallengesLabel: 'Debugging challenges:',
      overallProgressTitle: 'Animated Learning Progress',
      overallCurriculumLabel: 'Overall curriculum completion',
      continueLearningBtn: 'Continue Learning',
      topicsInProgressTitle: 'Topics Currently in Progress',
      noTopicsInProgress: 'Start any language track to see active modules in progress here.',
      recentlyCompletedTitle: 'Recently Completed Lessons',
      completedLessonsTitle: 'Completed Lessons',
      noCompletedLessons: 'No lessons completed yet. Finish a lesson in Learn Coding to track it here.',
      startFirstLesson: 'Start First Lesson',
      reviewLesson: 'Review',
      weeklyActivityTitle: 'Weekly Learning Activity',
      weeklyActivitySubtitle: 'Real daily study events over the last 7 days (lessons, code runs, challenges, debugs).',
      activityCountUnit: 'actions',
      milestoneReachedTitle: 'Milestone Reached!',
      dismissLabel: 'Dismiss',
      achievementsTitle: 'Achievement & Badge System',
      badgesEarnedCounter: 'Total badges earned',
      achievementHistoryTitle: 'Achievement History',
      noAchievementHistory: 'Earn badges automatically by completing lessons, running code, and solving challenges.',
      savedExercisesTitle: 'Saved Coding Exercises',
      noSavedExercises: 'No saved coding exercises yet. Run or submit a solution in Coding Practice.',
      solvedBadge: 'Solved',
      copyCode: 'Copy Code',
      copiedCode: 'Copied',
      resultsHeading: 'Your Coding Practice Results',
      resultsSubheadingPrefix: 'All code runs and submissions made while signed in as',
      loadingResults: 'Loading your results...',
      noSubmissions:
        'You have not recorded any Coding Practice attempts under this student account yet.',
      goToCodingPractice: 'Go to Coding Practice',
      tryPracticeQuiz: 'Try Practice Quiz',
      colQuestion: 'Question',
      colLanguage: 'Language',
      colMode: 'Mode',
      colVerdict: 'Verdict',
      colScore: 'Score',
      colSubmitted: 'Submitted',
      colCode: 'Code',
      view: 'View',
      hide: 'Hide',
    },
    admin: {
      accessLabel: 'Administrator Access',
      signInTitle: 'Admin Sign In',
      createAdminTitle: 'Create Single Admin Account',
      signInSubtitle:
        'Sign in with your administrator credentials to view student user details and all coding/quiz results.',
      createAdminSubtitle:
        'One-time setup: create your single administrator account. Once created, admin registration is permanently locked.',
      checkingStatus: 'Checking admin setup status...',
      singleAdminPolicy:
        'Single-Admin Policy: Only one admin account can be registered on this platform. After you create this account, nobody else can sign up as an admin.',
      alreadyRegisteredNote:
        'Admin account is already registered. Public admin signup is disabled.',
      adminNameLabel: 'Admin Name',
      adminNamePlaceholder: 'Enter administrator name',
      adminEmailLabel: 'Admin Email',
      passwordLabel: 'Password',
      passwordPlaceholderSignup: 'At least 8 characters',
      passwordPlaceholderLogin: 'Enter admin password',
      creatingAdmin: 'Creating Admin Account...',
      signingIn: 'Signing In...',
      createAdminBtn: 'Create Single Admin Account',
      signInBtn: 'Sign In as Admin',
      switchToLogin: 'Already created the admin account? Sign in instead',
      switchToSignup: 'Need to complete initial admin setup? Create admin account',
      panelLabel: 'Admin Panel · Single-Admin Protected',
      dashboardTitle: 'Student Results & User Details',
      signedInAs: 'Signed in as',
      refreshData: 'Refresh Data',
      signOut: 'Sign Out',
      shareLinkEyebrow: 'Share Student Sign-In Link',
      shareLinkTitle: 'Student Portal Invite Link',
      shareLinkDesc: 'Share this link with your students so they open the Student Panel directly.',
      usedLabel: 'Used',
      timesLabel: 'time(s).',
      copyLink: 'Copy Link',
      linkCopied: 'Link Copied',
      generateNewLink: 'Generate New Link',
      requireInviteLabel: 'Require this link for new student sign-ups',
      registeredStudents: 'Registered Students',
      studentAccountsDesc: 'Student portal accounts',
      totalAttempts: 'Total Question Attempts',
      codingRunsDesc: 'Coding runs & submissions',
      acceptedSolutions: 'Accepted Solutions',
      acceptanceRateSuffix: 'acceptance rate',
      noSubmissionsYet: 'No submissions yet',
      activeLearners: 'Active Learners',
      trackedProfilesDesc: 'Tracked progress profiles',
      tabResults: 'Student Results',
      tabStudents: 'Registered Students',
      tabProgress: 'Quiz & Progress Logs',
      searchPlaceholder: 'Search student, email, problem...',
      loadingRecords: 'Loading student records...',
      noMatchingAttempts: 'No coding practice attempts match your current filter yet.',
      noStudentsFound:
        'No registered students found yet. Students can create accounts in the Student Panel.',
      noProgressFound: 'No learner progress or quiz attempts recorded yet.',
      colStudent: 'Student',
      colQuestion: 'Question',
      colLanguage: 'Language',
      colMode: 'Mode',
      colVerdict: 'Verdict',
      colScore: 'Score',
      colAttemptedAt: 'Attempted At',
      colSolution: 'Solution',
      viewCode: 'View Code',
      hideCode: 'Hide Code',
      colStudentName: 'Student Name',
      colEmail: 'Email',
      colUserId: 'User ID',
      colAttempts: 'Attempts',
      colAccepted: 'Accepted',
      colMcqAnswered: 'MCQ Answered',
      colLessonsDone: 'Lessons Done',
      colJoined: 'Joined',
      colLearner: 'Learner',
      colMcqScore: 'MCQ Quiz Score',
      colCodeLabRuns: 'Code Lab Runs',
      colTutorQuestions: 'Tutor Questions',
      colLastTrack: 'Last Track',
      colUpdated: 'Updated',
      answeredSuffix: 'answered',
    },
  },
  hi: {
    brand: 'स्मार्ट AI कोडिंग ट्यूटर',
    nav: {
      home: 'होम',
      learn: 'कोडिंग सीखें',
      theory: 'थ्योरी',
      tutor: 'AI ट्यूटर',
      lab: 'कोड लैब',
      practice: 'अभ्यास',
      codingPractice: 'कोडिंग प्रैक्टिस',
      debugger: 'कोड डीबगर',
      student: 'छात्र पैनल',
      dashboard: 'डैशबोर्ड',
      adminSignIn: 'एडमिन साइन इन',
      admin: 'एडमिन',
      signOut: 'साइन आउट',
      lightMode: 'लाइट',
      darkMode: 'डार्क',
      switchToLight: 'लाइट थीम पर स्विच करें',
      switchToDark: 'डार्क थीम पर स्विच करें',
      switchLanguageAria: 'अंग्रेज़ी और हिंदी भाषा बदलें',
      backToHome: 'होम पेज पर लौटें',
    },
    footer: {
      tagline: 'स्मार्ट AI कोडिंग ट्यूटर · Python, Java, C++ और SQL में शुरुआती प्रोग्रामिंग',
      tutorials: 'ट्यूटोरियल',
      theory: 'थ्योरी',
      tutor: 'AI ट्यूटर',
      lab: 'कोड लैब',
      practice: 'अभ्यास',
      student: 'छात्र पैनल',
      adminLogin: 'एडमिन लॉगिन',
    },
    home: {
      eyebrow: 'शुरुआती प्रोग्रामिंग प्लेटफ़ॉर्म · Python, Java, C++ और SQL',
      title: 'अपने AI ट्यूटर के साथ कदम-दर-कदम कोडिंग सीखें',
      subtitle:
        'पहले ही दिन से प्रोग्रामिंग की मजबूत नींव बनाएं। व्यवस्थित ट्यूटोरियल पढ़ें, भाषा की थ्योरी समझें, कोड लैब में कोड चलाकर देखें, कभी भी प्रश्न पूछें और अपनी प्रगति ट्रैक करें।',
      startLearning: 'सीखना शुरू करें',
      readTheory: 'थ्योरी पढ़ें',
      fallbackTitle: 'इंटरैक्टिव Python, Java, C++ और SQL स्टूडियो',
      fallbackDesc: 'गाइडेड पाठ, स्पष्ट थ्योरी, लाइव कोड मूल्यांकन और तुरंत AI व्याख्या।',
      step1Title: '01. ट्यूटोरियल और थ्योरी',
      step1Desc: 'Python, Java, C++ और SQL के लिए सरल पाठ, थ्योरी नोट्स और सामान्य गलतियाँ।',
      step2Title: '02. कोड लैब में चलाएं',
      step2Desc: 'कोड लिखें या पेस्ट करें और आउटपुट, गलतियाँ व लाइन-दर-लाइन व्याख्या देखें।',
      step3Title: '03. AI ट्यूटर से पूछें',
      step3Desc: 'आसान भाषा में उत्तर और चरण-दर-चरण डीबगिंग सहायता प्राप्त करें।',
      step4Title: '04. अभ्यास प्रश्नोत्तरी',
      step4Desc: 'छोटे प्रश्नों और स्पष्ट व्याख्याओं के साथ अपनी समझ की जांच करें।',
      tracksTitle: 'प्रोग्रामिंग भाषा चुनें',
      tracksSubtitle:
        'सरलता के लिए Python, स्ट्रक्चर के लिए Java, सिस्टम के लिए C++ या डेटाबेस के लिए SQL चुनें।',
      viewFullProgress: 'पूरी प्रगति देखें',
      lessonsUnit: 'पाठ',
      trackProgress: 'ट्रैक प्रगति',
      openTrack: 'खोलें',
      continueLearning: 'सीखना जारी रखें',
      nextLessonLabel: 'अगला:',
    },
    learn: {
      title: 'कोडिंग सीखें',
      subtitlePrefix: 'चरण-दर-चरण शुरुआती पाठ:',
      completedCount: 'पूर्ण',
      curriculumSuffix: 'पाठ्यक्रम',
      lessonLabel: 'पाठ',
      completed: 'पूर्ण हुआ',
      markComplete: 'पूर्ण चिह्नित करें',
      tabOverview: 'थ्योरी और उदाहरण',
      tabExplanation: 'कोड की व्याख्या',
      tabMistakes: 'सामान्य गलतियाँ',
      theoryPoints: 'थ्योरी के मुख्य बिंदु',
      syntaxChecklist: 'त्वरित सिंटैक्स चेकलिस्ट',
      walkthroughNote:
        'नीचे दिए गए उदाहरण को कदम-दर-कदम समझें कि हर लाइन कैसे काम करती है।',
      mistakesNote:
        'शुरुआत में होने वाली इन सामान्य गलतियों को पहले ही पहचान लें।',
      avoidMistake: 'इस गलती से बचें',
      writeInstead: 'इसके बजाय यह लिखें',
      exampleCode: 'उदाहरण कोड',
      copyCode: 'कोड कॉपी करें',
      copied: 'कॉपी हो गया',
      tryInCodeLab: 'कोड लैब में आज़माएं',
      lessonCompletedToast: 'पाठ पूर्ण के रूप में सेव हो गया!',
      lessonUnmarkedToast: 'पाठ अपूर्ण चिह्नित किया गया।',
      copiedToast: 'उदाहरण कोड क्लिपबोर्ड पर कॉपी हो गया।',
    },
    theory: {
      title: 'प्रोग्रामिंग थ्योरी',
      subtitle: 'Python, Java, C++ और SQL के मुख्य सिद्धांत, कॉन्सेप्ट और प्रमुख शब्द।',
      topicsSuffix: 'थ्योरी विषय',
      topicLabel: 'विषय',
      theorySuffix: 'थ्योरी',
      corePoints: 'मुख्य थ्योरी बिंदु',
      keyTerms: 'प्रमुख शब्दावली',
      conceptExample: 'कॉन्सेप्ट उदाहरण',
      copyCode: 'कोड कॉपी करें',
      copied: 'कॉपी हो गया',
      askAiTutor: 'AI ट्यूटर से पूछें',
      tryInCodeLab: 'कोड लैब में आज़माएं',
      copiedToast: 'थ्योरी कोड क्लिपबोर्ड पर कॉपी हो गया।',
    },
    tutor: {
      title: 'AI ट्यूटर',
      subtitle:
        'सरल भाषा में कोडिंग के सवाल पूछें और उदाहरणों को सीधे कोड लैब में चलाकर देखें।',
      generalOption: 'सामान्य',
      newChat: 'नई चैट',
      welcomeMsg:
        'नमस्ते! मैं आपका स्मार्ट AI कोडिंग ट्यूटर हूँ। मुझसे Python, Java, C++ या SQL से जुड़ा कोई भी प्रश्न पूछें—चाहे कोई कॉन्सेप्ट समझना हो, उदाहरण चाहिए हो या कोई एरर ठीक करना हो।',
      you: 'आप',
      aiTutor: 'AI ट्यूटर',
      thinking: 'AI ट्यूटर टाइप कर रहा है...',
      openInCodeLab: 'कोड लैब में खोलें',
      copyCode: 'कोड कॉपी करें',
      copyReply: 'उत्तर कॉपी करें',
      copied: 'कॉपी हुआ',
      followUpLabel: 'अगले सुझाए गए प्रश्न:',
      followUpPrompts: [
        'इस पर एक छोटा अभ्यास प्रश्न दें',
        'शुरुआती लोग यहाँ सबसे आम गलती क्या करते हैं?',
        'इसे और सरल शब्दों में लाइन-दर-लाइन समझाएं',
      ],
      snippetAttached: 'कोड लैब स्निपेट जुड़ा है',
      linesUnit: 'लाइनें',
      placeholder:
        'Python, Java, C++, SQL से जुड़ा सवाल पूछें या डीबग करने के लिए कोड पेस्ट करें...',
      send: 'भेजें',
      starterPrompts: [
        'एक वास्तविक जीवन के उदाहरण से समझाएं कि variable क्या होता है?',
        'Python में for loop कैसे काम करता है?',
        'Java में public static void main की आवश्यकता क्यों होती है?',
        'C++ में std::cout क्या करता है?',
        'SQL में SELECT और WHERE कैसे काम करते हैं?',
      ],
    },
    lab: {
      title: 'लाइव कोडिंग प्लेग्राउंड',
      subtitle:
        'कस्टम stdin और सेव किए गए स्निपेट के साथ वास्तविक Java, Python, C++ और SQL प्रोग्राम लिखें, कंपाइल करें और चलाएं।',
      languageLabel: 'भाषा',
      samplesLabel: 'उदाहरण प्रोग्राम',
      selectSample: 'उदाहरण चुनें...',
      starter: 'कोड रीसेट करें',
      reset: 'कोड रीसेट करें',
      saveCode: 'कोड सेव करें',
      loadCode: 'कोड लोड करें',
      savedSnippetsTitle: 'सेव किए गए कोड स्निपेट',
      snippetTitlePlaceholder: 'स्निपेट का नाम (जैसे Java Scanner Sum)',
      saveNow: 'सेव करें',
      noSavedSnippets: 'अभी कोई स्निपेट सेव नहीं है। कोड लिखें और "कोड सेव करें" पर क्लिक करें।',
      loadBtn: 'लोड करें',
      deleteBtn: 'हटाएं',
      savedToast: 'कोड स्निपेट सेव हो गया!',
      loadedToast: 'स्निपेट एडिटर में लोड हो गया।',
      deletedToast: 'स्निपेट हटा दिया गया।',
      askAiTutor: 'AI ट्यूटर से पूछें',
      runAndExplain: 'कोड चलाएं',
      analyzing: 'चल रहा है...',
      paste: 'पेस्ट',
      copy: 'कोड कॉपी करें',
      copied: 'कॉपी हुआ',
      clear: 'एडिटर साफ़ करें',
      placeholder: 'यहाँ अपना कोड लिखें या पेस्ट करें (Ctrl+V / Cmd+V)...',
      stdinLabel: 'कस्टम इनपुट (stdin)',
      stdinPlaceholder: 'यहाँ मानक इनपुट लिखें (हर मान अलग लाइन में)...',
      tabOutput: 'आउटपुट कंसोल',
      tabMistakes: 'गलतियाँ',
      tabExplanation: 'व्याख्या',
      tabTheory: 'थ्योरी',
      errorFound: 'निष्पादन त्रुटि',
      compileErrorLabel: 'कंपाइलेशन त्रुटि',
      runtimeErrorLabel: 'रनटाइम त्रुटि',
      timeoutErrorLabel: 'समय सीमा समाप्त (Timeout)',
      ranCleanly: 'सफलतापूर्वक चला',
      engineLabel: 'रनटाइम',
      requestFailed: 'कोड चलाने का अनुरोध विफल रहा',
      emptyTitle: 'कोड लिखें या उदाहरण चुनें, फिर "कोड चलाएं" पर क्लिक करें',
      emptyDesc:
        'आपका कोड बैकएंड रनटाइम पर वास्तविक रूप से चलता है और असली stdout, stderr और समय दिखाता है।',
      noStdout: '(प्रोग्राम बिना किसी आउटपुट के समाप्त हुआ)',
      summary: 'निष्पादन विवरण',
      noMistakes: 'कोई कंपाइलेशन या रनटाइम त्रुटि नहीं।',
      fixLabel: 'सुधार:',
      theoryPointsTitle: 'थ्योरी बिंदु',
      tip: 'सुझाव: जब कोड Scanner, input() या std::cin पढ़ता हो तो कस्टम इनपुट (stdin) का उपयोग करें।',
      resetToast: 'एडिटर डिफ़ॉल्ट स्टार्टर प्रोग्राम पर रीसेट हो गया।',
      copiedToast: 'कोड क्लिपबोर्ड पर कॉपी हो गया।',
      runSuccessToast: 'प्रोग्राम सफलतापूर्वक चलाया गया!',
      clearedToast: 'एडिटर साफ़ हो गया।',
    },
    practice: {
      title: 'अभ्यास प्रश्नोत्तरी',
      subtitlePrefix: 'अपने शुरुआती कोडिंग ज्ञान की जांच करें',
      correctLabel: 'सही',
      answeredLabel: 'उत्तर दिए गए',
      allTopics: 'सभी विषय',
      questionOf: 'प्रश्न',
      ofWord: 'में से',
      retrySet: 'सेट फिर से करें',
      correctBadge: 'सही',
      incorrectBadge: 'गलत',
      correctAnswer: 'सही उत्तर',
      notQuite: 'सही नहीं — कारण जानें:',
      previous: 'पिछला',
      nextQuestion: 'अगला प्रश्न',
    },
    codingPractice: {
      title: 'कोडिंग प्रैक्टिस',
      subtitlePrefix: 'Python, Java या C++ में वास्तविक प्रोग्रामिंग प्रश्न हल करें',
      solvedLabel: 'हल किए गए',
      topicLabel: 'विषय',
      allTopics: 'सभी विषय',
      allDifficulties: 'सभी',
      problemsHeading: 'प्रश्न सूची',
      selectQuestionHint: 'हल करने के लिए कोई प्रश्न चुनें',
      noMatch: 'चुने गए विषय और कठिनाई से कोई प्रश्न मेल नहीं खाता। ऊपर फ़िल्टर बदलकर देखें।',
      solvedBadge: 'हल किया गया',
      problemPrefix: 'प्रश्न',
      inputFormat: 'इनपुट प्रारूप',
      outputFormat: 'आउटपुट प्रारूप',
      constraints: 'सीमाएं (Constraints)',
      sampleInput: 'उदाहरण इनपुट',
      sampleOutput: 'उदाहरण आउटपुट',
      exampleNote: 'उदाहरण नोट:',
      reset: 'रीसेट',
      copy: 'कॉपी',
      copied: 'कॉपी हुआ',
      editorPlaceholder: 'यहाँ अपना समाधान कोड लिखें...',
      stdinHint: 'मानक इनपुट (stdin) से पढ़ता है और टेस्ट केस से stdout की तुलना करता है।',
      runCode: 'कोड चलाएं',
      running: 'चल रहा है...',
      submitCode: 'सबमिट करें',
      submitting: 'सबमिट हो रहा है...',
      outputTitle: 'आउटपुट और टेस्ट परिणाम',
      testCasesPassed: 'टेस्ट केस पास हुए',
      emptyTitle: 'ऊपर अपना कोड लिखें और "कोड चलाएं" या "सबमिट करें" पर क्लिक करें।',
      emptyDesc:
        'कोड चलाएं उदाहरण इनपुट की जांच करता है; सबमिट करें सभी और छिपे हुए टेस्ट केस का मूल्यांकन करता है।',
      compileError: 'कंपाइलेशन त्रुटि',
      acceptedSubmit: 'स्वीकृत (Accepted) — सभी टेस्ट केस पास हो गए!',
      acceptedSample: 'उदाहरण टेस्ट केस पर स्वीकृत — सबमिट करने के लिए तैयार!',
      hiddenCaseNote: 'छिपे हुए टेस्ट केस का विवरण गोपनीय रखा गया है। स्थिति:',
      inputCol: 'इनपुट',
      expectedCol: 'अपेक्षित आउटपुट',
      yourOutputCol: 'आपका आउटपुट',
      stderrLabel: 'रनटाइम त्रुटि / stderr',
      hintsTitle: 'संकेत (Hints)',
      showHint: 'संकेत देखें',
      nextHint: 'अगला संकेत',
      hintPrefix: 'संकेत',
      acceptedToast: 'स्वीकृत! सभी टेस्ट केस पास हो गए।',
      wrongAnswerToast: 'कुछ टेस्ट केस अभी पास नहीं हुए। विवरण नीचे देखें।',
      resetToast: 'एडिटर स्टार्टर कोड पर रीसेट हो गया।',
      copiedToast: 'समाधान कोड क्लिपबोर्ड पर कॉपी हो गया।',
    },
    debugger: {
      title: 'कोड डीबगर',
      subtitle:
        'आसान व्याख्या और सुधारे हुए कोड के साथ Java, Python, C++ या SQL में सिंटैक्स और लॉजिकल त्रुटियाँ खोजें।',
      sampleBug: 'उदाहरण बग',
      debugCode: 'कोड डीबग करें',
      debugging: 'डीबग हो रहा है...',
      paste: 'पेस्ट',
      copy: 'कॉपी',
      copied: 'कॉपी हुआ',
      clear: 'साफ़ करें',
      placeholder:
        'सिंटैक्स और लॉजिकल त्रुटियों की जांच के लिए यहाँ अपना कोड लिखें या पेस्ट करें...',
      inspectingPrefix: 'आपके',
      inspectingSuffix: 'कोड में सिंटैक्स और लॉजिकल त्रुटियों की जांच हो रही है...',
      emptyTitle: 'कोड लिखें या पेस्ट करें, फिर "कोड डीबग करें" पर क्लिक करें',
      emptyDesc:
        'AI विश्लेषण सिंटैक्स और लॉजिकल बग ढूंढेगा, लाइन नंबर दिखाएगा, कारण समझाएगा और कॉपी करने योग्य सही कोड देगा।',
      issueSingle: 'त्रुटि',
      issuePlural: 'त्रुटियाँ',
      detectedSuffix: 'मिलीं',
      issuesDetected: 'त्रुटियाँ मिलीं',
      noErrors: 'कोई त्रुटि नहीं मिली',
      errorBreakdown: 'त्रुटियों का विवरण',
      whyOccurred: 'यह त्रुटि क्यों हुई:',
      suggestedCode: 'सुझाया गया सही कोड',
      applyFix: 'एडिटर में लागू करें',
      copyCorrected: 'सही कोड कॉपी करें',
      copiedCorrected: 'सही कोड कॉपी हुआ',
      howFixWorks: 'सुधार कैसे काम करता है',
      tip: 'सुझाव: भाषा का उदाहरण देखने के लिए "उदाहरण बग" पर क्लिक करें या अपना कोड पेस्ट करें।',
      catSyntax: 'सिंटैक्स त्रुटि',
      catLogical: 'लॉजिकल त्रुटि',
      catRuntime: 'रनटाइम जोखिम',
      fixAppliedToast: 'सुधारा गया कोड एडिटर में लागू हो गया।',
      copiedFixToast: 'सही कोड क्लिपबोर्ड पर कॉपी हो गया।',
      debugCleanToast: 'कोड में कोई त्रुटि नहीं मिली।',
      debugIssuesToast: 'डीबग विश्लेषण तैयार है — नीचे विवरण देखें।',
      challengesHeading: 'डीबगिंग चुनौतियाँ',
      challengeSolvedBadge: 'हल किया गया',
      challengeSolvedToast: 'डीबगिंग चुनौती सफलतापूर्वक हल हो गई!',
    },
    dashboard: {
      title: 'लर्निंग डैशबोर्ड',
      subtitle: 'अपने पाठ, क्विज़ सटीकता, कोड लैब अभ्यास और AI ट्यूटर प्रश्न ट्रैक करें।',
      resetProgress: 'प्रगति रीसेट करें',
      confirmReset: 'रीसेट की पुष्टि करें',
      cancel: 'रद्द करें',
      backToHome: 'होम पेज पर लौटें',
      signedInAdmin: 'एडमिन के रूप में साइन इन',
      signedInStudent: 'छात्र के रूप में साइन इन',
      portalAccess: 'पोर्टल एक्सेस',
      adminDescSuffix: 'पूर्ण एडमिनिस्ट्रेटर एक्सेस सक्रिय है।',
      studentDescSuffix: 'आपके कोडिंग सबमिशन और प्रगति आपके छात्र खाते में सेव होते हैं।',
      guestAccessDesc:
        'एडमिन साइन इन के माध्यम से केवल एडमिनिस्ट्रेटर ही साइन इन कर सकते हैं। छात्र नीचे दिए गए छात्र पैनल या एडमिन द्वारा साझा लिंक से साइन इन करें।',
      openAdminPanel: 'एडमिन पैनल खोलें',
      signOut: 'साइन आउट',
      adminSignIn: 'एडमिन साइन इन',
      studentPanel: 'छात्र पैनल',
      studentOut: 'छात्र साइन आउट',
      studentPanelSignIn: 'छात्र पैनल साइन इन',
      lessonsCompleted: 'पूर्ण किए गए पाठ',
      curriculumPctSuffix: 'शुरुआती पाठ्यक्रम का हिस्सा',
      quizAccuracy: 'क्विज़ सटीकता',
      correctOutOf: 'सही, कुल',
      answeredSuffix: 'उत्तर दिए गए',
      codeLabRuns: 'कोड लैब रन',
      programsTested: 'एडिटर में जांचे गए प्रोग्राम',
      tutorQuestions: 'AI ट्यूटर प्रश्न',
      questionsAsked: 'मेंटर से पूछे गए प्रश्न',
      nextStepEyebrow: 'अगला सुझाया गया कदम',
      allDoneTitle:
        'आपने सभी शुरुआती पाठ पूरे कर लिए हैं! अब अभ्यास क्विज़ या कोड लैब आज़माएं।',
      continueLesson: 'पाठ जारी रखें',
      reviewLessons: 'पाठ दोहराएं',
      openPractice: 'अभ्यास खोलें',
      progressByLang: 'भाषा के अनुसार प्रगति',
      trackComplete: 'ट्रैक पूर्ण',
      tutorialsLabel: 'ट्यूटोरियल',
      quizScoreLabel: 'क्विज़ स्कोर',
      correctUnit: 'सही',
      studyPrefix: 'पढ़ें',
      achievementsTitle: 'उपलब्धि बैज',
      achievementsSubtitle: 'आपके वास्तविक पाठ, क्विज़ और कोडिंग अभ्यास से स्वतः अर्जित।',
      badgesEarnedLabel: 'अर्जित बैज',
      achievementHistoryTitle: 'उपलब्धि इतिहास',
      noAchievementsYet: 'अपना पहला बैज पाने के लिए पाठ, कोड रन या डीबगिंग चुनौतियाँ पूरी करें।',
      unlockedOnLabel: 'अर्जित तिथि',
      unlockedLabel: 'अर्जित',
      lockedLabel: 'प्रगति में',
      resetToast: 'सीखने की प्रगति रीसेट कर दी गई है।',
    },
    student: {
      portalLabel: 'छात्र पोर्टल',
      signInTitle: 'छात्र साइन इन',
      signUpTitle: 'छात्र खाता बनाएं',
      authSubtitle:
        'अपनी कोडिंग प्रैक्टिस सबमिशन, क्विज़ स्कोर और पाठ प्रगति देखने के लिए छात्र खाते से साइन इन करें।',
      loginTab: 'छात्र लॉगिन',
      signUpTab: 'छात्र साइन अप',
      inviteVerified: 'एडमिन आमंत्रण लिंक सत्यापित हो गया है। नीचे साइन अप या साइन इन करें।',
      fullName: 'पूरा नाम',
      fullNamePlaceholder: 'अपना पूरा नाम लिखें',
      inviteLabel: 'एडमिन आमंत्रण लिंक या कोड',
      inviteRequired: '(आवश्यक)',
      invitePlaceholder: 'एडमिन द्वारा साझा किया गया लिंक या कोड पेस्ट करें',
      emailLabel: 'छात्र ईमेल',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholderSignup: 'कम से कम 6 अक्षर',
      passwordPlaceholderLogin: 'अपना पासवर्ड दर्ज करें',
      creatingAccount: 'खाता बन रहा है...',
      signingIn: 'साइन इन हो रहा है...',
      createAccountBtn: 'छात्र खाता बनाएं',
      signInBtn: 'छात्र पैनल में साइन इन करें',
      panelLabel: 'छात्र पैनल',
      joinedLabel: 'शामिल हुए',
      refresh: 'रिफ्रेश',
      solveProblems: 'प्रश्न हल करें',
      signOut: 'साइन आउट',
      codingAttempts: 'कोडिंग प्रयास',
      runsRecorded: 'दर्ज किए गए रन और सबमिशन',
      acceptedSolutions: 'स्वीकृत समाधान',
      passedAll: 'सभी जांचे गए केस पास हुए',
      quizAccuracy: 'MCQ क्विज़ सटीकता',
      correctAnswers: 'सही उत्तर',
      lessonsCompleted: 'पूर्ण किए गए पाठ',
      codeLabRunsLabel: 'कोड लैब रन:',
      codingChallengesLabel: 'हल किए गए कोडिंग प्रश्न:',
      debugChallengesLabel: 'डीबगिंग चुनौतियाँ:',
      overallProgressTitle: 'एनिमेटेड लर्निंग प्रगति',
      overallCurriculumLabel: 'कुल पाठ्यक्रम पूर्णता',
      continueLearningBtn: 'सीखना जारी रखें',
      topicsInProgressTitle: 'प्रगति में विषय',
      noTopicsInProgress: 'सक्रिय मॉड्यूल देखने के लिए कोई भी भाषा ट्रैक शुरू करें।',
      recentlyCompletedTitle: 'हाल ही में पूरे किए गए पाठ',
      completedLessonsTitle: 'पूर्ण किए गए पाठ',
      noCompletedLessons: 'अभी कोई पाठ पूर्ण नहीं हुआ है। यहाँ देखने के लिए "कोडिंग सीखें" में एक पाठ पूरा करें।',
      startFirstLesson: 'पहला पाठ शुरू करें',
      reviewLesson: 'दोहराएं',
      weeklyActivityTitle: 'साप्ताहिक शिक्षण गतिविधि',
      weeklyActivitySubtitle: 'पिछले 7 दिनों में वास्तविक दैनिक अध्ययन गतिविधियाँ।',
      activityCountUnit: 'गतिविधियाँ',
      milestoneReachedTitle: 'मील का पत्थर हासिल!',
      dismissLabel: 'बंद करें',
      achievementsTitle: 'उपलब्धि और बैज प्रणाली',
      badgesEarnedCounter: 'कुल अर्जित बैज',
      achievementHistoryTitle: 'उपलब्धि इतिहास',
      noAchievementHistory: 'पाठ पूरे करके, कोड चलाकर और चुनौतियाँ हल करके स्वतः बैज अर्जित करें।',
      savedExercisesTitle: 'सहेजे गए कोडिंग अभ्यास',
      noSavedExercises: 'अभी कोई कोडिंग अभ्यास सहेजा नहीं गया है। कोडिंग प्रैक्टिस में समाधान चलाएं या सबमिट करें।',
      solvedBadge: 'हल किया गया',
      copyCode: 'कोड कॉपी करें',
      copiedCode: 'कॉपी हुआ',
      resultsHeading: 'आपके कोडिंग प्रैक्टिस परिणाम',
      resultsSubheadingPrefix: 'इस छात्र खाते से किए गए सभी कोड रन और सबमिशन:',
      loadingResults: 'आपके परिणाम लोड हो रहे हैं...',
      noSubmissions: 'इस छात्र खाते से अभी तक कोई कोडिंग प्रैक्टिस प्रयास दर्ज नहीं हुआ है।',
      goToCodingPractice: 'कोडिंग प्रैक्टिस पर जाएं',
      tryPracticeQuiz: 'अभ्यास क्विज़ आज़माएं',
      colQuestion: 'प्रश्न',
      colLanguage: 'भाषा',
      colMode: 'मोड',
      colVerdict: 'निर्णय',
      colScore: 'स्कोर',
      colSubmitted: 'सबमिट समय',
      colCode: 'कोड',
      view: 'देखें',
      hide: 'छुपाएं',
    },
    admin: {
      accessLabel: 'एडमिनिस्ट्रेटर एक्सेस',
      signInTitle: 'एडमिन साइन इन',
      createAdminTitle: 'एकमात्र एडमिन खाता बनाएं',
      signInSubtitle:
        'छात्रों का विवरण और सभी कोडिंग/क्विज़ परिणाम देखने के लिए अपने एडमिन क्रेडेंशियल से साइन इन करें।',
      createAdminSubtitle:
        'एक-बार सेटअप: अपना एकमात्र एडमिन खाता बनाएं। इसके बनने के बाद एडमिन पंजीकरण स्थायी रूप से लॉक हो जाएगा।',
      checkingStatus: 'एडमिन सेटअप स्थिति की जांच हो रही है...',
      singleAdminPolicy:
        'सिंगल-एडमिन नीति: इस प्लेटफ़ॉर्म पर केवल एक एडमिन खाता पंजीकृत किया जा सकता है। इसके बाद कोई और एडमिन साइन अप नहीं कर पाएगा।',
      alreadyRegisteredNote:
        'एडमिन खाता पहले से पंजीकृत है। नया एडमिन साइन अप बंद है।',
      adminNameLabel: 'एडमिन नाम',
      adminNamePlaceholder: 'एडमिनिस्ट्रेटर का नाम दर्ज करें',
      adminEmailLabel: 'एडमिन ईमेल',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholderSignup: 'कम से कम 8 अक्षर',
      passwordPlaceholderLogin: 'एडमिन पासवर्ड दर्ज करें',
      creatingAdmin: 'एडमिन खाता बन रहा है...',
      signingIn: 'साइन इन हो रहा है...',
      createAdminBtn: 'एकमात्र एडमिन खाता बनाएं',
      signInBtn: 'एडमिन के रूप में साइन इन करें',
      switchToLogin: 'पहले से एडमिन खाता बना चुके हैं? साइन इन करें',
      switchToSignup: 'प्रारंभिक एडमिन सेटअप पूरा करना है? एडमिन खाता बनाएं',
      panelLabel: 'एडमिन पैनल · सिंगल-एडमिन सुरक्षित',
      dashboardTitle: 'छात्र परिणाम और उपयोगकर्ता विवरण',
      signedInAs: 'साइन इन:',
      refreshData: 'डेटा रिफ्रेश करें',
      signOut: 'साइन आउट',
      shareLinkEyebrow: 'छात्र साइन-इन लिंक साझा करें',
      shareLinkTitle: 'छात्र पोर्टल आमंत्रण लिंक',
      shareLinkDesc: 'अपने छात्रों के साथ यह लिंक साझा करें ताकि वे सीधे छात्र पैनल खोल सकें।',
      usedLabel: 'उपयोग:',
      timesLabel: 'बार।',
      copyLink: 'लिंक कॉपी करें',
      linkCopied: 'लिंक कॉपी हुआ',
      generateNewLink: 'नया लिंक बनाएं',
      requireInviteLabel: 'नए छात्र साइन-अप के लिए यह लिंक अनिवार्य करें',
      registeredStudents: 'पंजीकृत छात्र',
      studentAccountsDesc: 'छात्र पोर्टल खाते',
      totalAttempts: 'कुल प्रश्न प्रयास',
      codingRunsDesc: 'कोडिंग रन और सबमिशन',
      acceptedSolutions: 'स्वीकृत समाधान',
      acceptanceRateSuffix: 'स्वीकृति दर',
      noSubmissionsYet: 'अभी कोई सबमिशन नहीं',
      activeLearners: 'सक्रिय शिक्षार्थी',
      trackedProfilesDesc: 'ट्रैक किए गए प्रगति प्रोफ़ाइल',
      tabResults: 'छात्र परिणाम',
      tabStudents: 'पंजीकृत छात्र',
      tabProgress: 'क्विज़ और प्रगति लॉग',
      searchPlaceholder: 'छात्र, ईमेल या प्रश्न खोजें...',
      loadingRecords: 'छात्र रिकॉर्ड लोड हो रहे हैं...',
      noMatchingAttempts: 'आपके फ़िल्टर से मेल खाने वाला कोई कोडिंग प्रयास अभी नहीं मिला।',
      noStudentsFound:
        'अभी कोई पंजीकृत छात्र नहीं मिला। छात्र पैनल में छात्र खाता बना सकते हैं।',
      noProgressFound: 'अभी कोई प्रगति या क्विज़ प्रयास दर्ज नहीं हुआ है।',
      colStudent: 'छात्र',
      colQuestion: 'प्रश्न',
      colLanguage: 'भाषा',
      colMode: 'मोड',
      colVerdict: 'निर्णय',
      colScore: 'स्कोर',
      colAttemptedAt: 'प्रयास समय',
      colSolution: 'समाधान',
      viewCode: 'कोड देखें',
      hideCode: 'कोड छुपाएं',
      colStudentName: 'छात्र का नाम',
      colEmail: 'ईमेल',
      colUserId: 'यूज़र ID',
      colAttempts: 'प्रयास',
      colAccepted: 'स्वीकृत',
      colMcqAnswered: 'MCQ उत्तर',
      colLessonsDone: 'पूर्ण पाठ',
      colJoined: 'शामिल हुए',
      colLearner: 'शिक्षार्थी',
      colMcqScore: 'MCQ क्विज़ स्कोर',
      colCodeLabRuns: 'कोड लैब रन',
      colTutorQuestions: 'ट्यूटर प्रश्न',
      colLastTrack: 'अंतिम ट्रैक',
      colUpdated: 'अपडेट समय',
      answeredSuffix: 'उत्तर दिए',
    },
  },
};
