import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { assessmentQuestions } from '../utils/assessmentData';
import { getCompletionPercentage, getMissingRequiredQuestions } from '../utils/assessmentScoring';

const AssessmentContext = createContext(null);

const initialAnswers = (() => {
  try {
    return JSON.parse(localStorage.getItem('career_ai_assessment'))?.answers || {};
  } catch {
    return {};
  }
})();

const initialSession = (() => {
  try {
    return JSON.parse(localStorage.getItem('career_ai_assessment'))?.sessionId || null;
  } catch {
    return null;
  }
})();

export function AssessmentProvider({ children }) {
  const [answers, setAnswers] = useState(initialAnswers);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [assessmentId, setAssessmentIdState] = useState(initialSession);

  // Persisted alongside answers so the result page can still fetch the
  // backend's stored result after a reload or navigation.
  const setAssessmentId = useCallback((id) => {
    setAssessmentIdState(id);
    try {
      const raw = JSON.parse(localStorage.getItem('career_ai_assessment') || '{}');
      localStorage.setItem('career_ai_assessment', JSON.stringify({ ...raw, sessionId: id }));
    } catch {
      /* storage unavailable: session only lives in memory this mount */
    }
  }, []);

  const setAnswer = useCallback((questionId, answer) => {
    setAnswers((current) => {
      const next = { ...current, [questionId]: answer };
      // Write-through so a reload (or the result page) can re-score from disk.
      try {
        localStorage.setItem('career_ai_assessment', JSON.stringify({ answers: next }));
      } catch {
        /* storage unavailable: scoring still works for this mount */
      }
      return next;
    });
  }, []);

  const resetAssessment = useCallback(() => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setAssessmentIdState(null);
    localStorage.removeItem('career_ai_assessment');
  }, []);

  const value = useMemo(() => {
    const currentQuestion = assessmentQuestions[currentQuestionIndex];
    const missingQuestions = getMissingRequiredQuestions(answers);
    return {
      answers,
      setAnswer,
      currentQuestion,
      currentQuestionIndex,
      setCurrentQuestionIndex,
      assessmentId,
      setAssessmentId,
      resetAssessment,
      completion: getCompletionPercentage(answers),
      missingQuestions,
      isComplete: missingQuestions.length === 0,
      totalQuestions: assessmentQuestions.length,
    };
  }, [answers, assessmentId, currentQuestionIndex, resetAssessment, setAnswer]);

  return <AssessmentContext.Provider value={value}>{children}</AssessmentContext.Provider>;
}

export function useAssessmentContext() {
  const context = useContext(AssessmentContext);
  if (!context) {
    throw new Error('useAssessmentContext must be used inside AssessmentProvider');
  }
  return context;
}
