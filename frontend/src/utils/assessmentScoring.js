import { assessmentQuestions, assessmentSections, defaultCareerPreviews } from './assessmentData';

const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));

/**
 * Maps the backend AssessmentResultResponse (0–5 Likert averages) onto the
 * percentage-based shape the result page renders, filling chart data from the
 * client-side computation when answers are available.
 */
export function mapBackendResult(backend, clientResult) {
  if (!backend || typeof backend !== 'object' || backend.overallScore === undefined) {
    return clientResult || null;
  }
  const pct = (value) => clamp((Number(value) || 0) * 20);
  const weaknesses = Array.isArray(backend.weaknesses) ? backend.weaknesses : [];
  const strengthsFromServer = Array.isArray(backend.strengths) ? backend.strengths : [];
  return {
    overallScore: pct(backend.overallScore),
    technicalScore: pct(backend.technicalScore),
    aptitudeScore: pct(backend.aptitudeScore),
    personalityScore: pct(backend.personalityScore),
    interestScore: pct(backend.interestScore),
    personalityType: backend.personalityType || clientResult?.personalityType || 'Adaptive Explorer',
    recommendedCategory: backend.recommendedCategory || null,
    strengths: strengthsFromServer.length ? strengthsFromServer : (clientResult?.strengths || ['Fast technical growth potential', 'Good problem framing instinct', 'Broad domain curiosity']),
    improvementAreas: weaknesses.length ? weaknesses : (clientResult?.improvementAreas || ['Deepen one core programming stack', 'Build speed with reasoning practice', 'Explore adjacent career domains']),
    technicalBySkill: clientResult?.technicalBySkill || [],
    interestDistribution: clientResult?.interestDistribution || [],
    careers: defaultCareerPreviews,
  };
}

export function getQuestionSection(question) {
  return assessmentSections.find((section) => section.id === question.sectionId);
}

export function getAnsweredCount(answers) {
  return assessmentQuestions.filter((question) => {
    const answer = answers[question.id];
    return Array.isArray(answer) ? answer.length > 0 : answer !== undefined && answer !== '';
  }).length;
}

export function getCompletionPercentage(answers) {
  return clamp((getAnsweredCount(answers) / assessmentQuestions.length) * 100);
}

export function isQuestionAnswered(question, answers) {
  const answer = answers[question.id];
  if (question.type === 'multi') return Array.isArray(answer) && answer.length >= (question.minSelections || 1);
  return answer !== undefined && answer !== '';
}

export function getMissingRequiredQuestions(answers) {
  return assessmentQuestions.filter((question) => question.required && !isQuestionAnswered(question, answers));
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length;
}

/**
 * Scores a completed standard assessment from REAL answers.
 *
 * `questions` are the normalized server questions (see useAssessment), whose
 * options carry { value: optionId, label } ordered by displayOrder. The
 * backend weights each option by its position (1..N) — see V8/V9 migrations —
 * so we score the same way: chosen option position / section max.
 *
 * Returns null when there is nothing to score (never fabricates zeros from a
 * stale local question bank — that is what used to render the all-zero page).
 */
export function calculateAssessmentResult(answers = {}, questions = []) {
  if (!questions.length) return null;

  const answered = questions.filter((q) => {
    const answer = answers[q.id];
    return Array.isArray(answer) ? answer.length > 0 : answer !== undefined && answer !== '';
  });
  if (!answered.length) return null;

  const optionPosition = (question, value) => {
    const options = question.options || [];
    const index = options.findIndex((option) => String(option.value) === String(value));
    return index >= 0 ? index + 1 : null;
  };

  const sectionScorePercent = (sectionId) => {
    const sectionQuestions = questions.filter((q) => q.sectionId === sectionId);
    if (!sectionQuestions.length) return 0;
    const values = [];
    for (const question of sectionQuestions) {
      const answer = answers[question.id];
      if (Array.isArray(answer)) {
        // Multi-select (interest survey): average the chosen positions.
        const positions = answer.map((value) => optionPosition(question, value)).filter(Boolean);
        if (positions.length) values.push(average(positions));
      } else if (answer !== undefined && answer !== '') {
        const position = optionPosition(question, answer);
        if (position) values.push(position);
      }
    }
    if (!values.length) return 0;
    const maxPosition = Math.max(...sectionQuestions.map((q) => (q.options || []).length), 1);
    return clamp((average(values) / maxPosition) * 100);
  };

  const technicalScore = sectionScorePercent('technical');
  const aptitudeScore = sectionScorePercent('aptitude');
  const personalityScore = sectionScorePercent('personality');
  const interestScore = sectionScorePercent('interests');
  const overallScore = clamp((technicalScore * 0.3) + (aptitudeScore * 0.3) + (personalityScore * 0.2) + (interestScore * 0.2));

  const shortSubject = (title) => {
    const words = String(title || 'Skill').replace(/\?+$/, '').split(/\s+/).slice(0, 3).join(' ');
    return words.length > 18 ? `${words.slice(0, 16)}…` : words;
  };

  const technicalBySkill = questions
    .filter((q) => q.sectionId === 'technical')
    .map((question) => {
      const position = optionPosition(question, answers[question.id]) || 1;
      const maxPosition = Math.max((question.options || []).length, 1);
      return { subject: shortSubject(question.title), score: clamp((position / maxPosition) * 100) };
    });

  const interestDistribution = questions
    .filter((q) => q.sectionId === 'interests')
    .flatMap((question) => {
      const answer = answers[question.id];
      const chosen = Array.isArray(answer) ? answer : [answer];
      return chosen
        .filter((value) => value !== undefined && value !== '')
        .map((value) => {
          const option = (question.options || []).find((item) => String(item.value) === String(value));
          const position = optionPosition(question, value) || 1;
          const maxPosition = Math.max((question.options || []).length, 1);
          return { name: option?.label || shortSubject(question.title), value: Math.max(8, clamp((position / maxPosition) * 100)) };
        });
    });

  const selectedInterestLabels = interestDistribution.map((item) => item.name);
  const personalityType = personalityScore >= 82
    ? 'Strategic Builder'
    : personalityScore >= 68
      ? 'Collaborative Problem Solver'
      : 'Adaptive Explorer';

  const strengths = [
    technicalScore >= 70 ? 'Strong technical foundation' : 'Fast technical growth potential',
    aptitudeScore >= 70 ? 'Clear analytical reasoning' : 'Good problem framing instinct',
    selectedInterestLabels.some((name) => /data|ai|intelligence/i.test(name)) ? 'Data-driven curiosity' : 'Broad domain curiosity',
  ];

  const improvementAreas = [
    technicalScore < 75 ? 'Deepen one core programming stack' : 'Practice system design depth',
    aptitudeScore < 75 ? 'Build speed with reasoning practice' : 'Improve advanced numerical fluency',
    selectedInterestLabels.length < 5 ? 'Explore adjacent career domains' : 'Prioritize your top two interests',
  ];

  return {
    overallScore,
    technicalScore,
    aptitudeScore,
    personalityScore,
    interestScore,
    technicalBySkill,
    interestDistribution,
    personalityType,
    strengths,
    improvementAreas,
    careers: defaultCareerPreviews,
  };
}
