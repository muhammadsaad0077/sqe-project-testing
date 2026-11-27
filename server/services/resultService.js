const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Pure business-logic function: grades an examination.
 *
 * @param {Array<{_id|id, correctAnswer:string, marks:number}>} examQuestions
 * @param {Array<{questionId, selected:string}>|null|undefined} studentAnswers
 * @param {number} [passingMarks=0] marks needed to pass (obtained >= passingMarks)
 * @returns {{totalMarks, obtainedMarks, percentage, status:'Pass'|'Fail',
 *            correctCount, incorrectCount, unansweredCount, details:Array}}
 */
function calculateExamResult(examQuestions, studentAnswers, passingMarks = 0) {
  if (!Array.isArray(examQuestions)) {
    throw new TypeError('examQuestions must be an array');
  }
  if (studentAnswers !== null && studentAnswers !== undefined && !Array.isArray(studentAnswers)) {
    throw new TypeError('studentAnswers must be an array');
  }

  // Last answer wins if a question appears twice; blank answers count as unanswered.
  const answerMap = new Map();
  for (const a of studentAnswers || []) {
    if (a && a.questionId != null && a.selected != null && a.selected !== '') {
      answerMap.set(String(a.questionId), a.selected);
    }
  }

  let totalMarks = 0;
  let obtainedMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const details = [];

  for (const q of examQuestions) {
    const marks = Number.isFinite(q.marks) && q.marks > 0 ? q.marks : 0;
    const questionId = String(q._id != null ? q._id : q.id);
    totalMarks += marks;

    const selected = answerMap.has(questionId) ? answerMap.get(questionId) : null;
    let outcome;
    let awarded = 0;

    if (selected === null) {
      outcome = 'unanswered';
      unansweredCount += 1;
    } else if (selected === q.correctAnswer) {
      outcome = 'correct';
      awarded = marks;
      correctCount += 1;
    } else {
      outcome = 'incorrect';
      incorrectCount += 1;
    }

    obtainedMarks += awarded;
    details.push({ questionId, selected, correctAnswer: q.correctAnswer, outcome, marks, awarded });
  }

  const percentage = totalMarks > 0 ? round2((obtainedMarks / totalMarks) * 100) : 0;
  const status = totalMarks > 0 && obtainedMarks >= passingMarks ? 'Pass' : 'Fail';

  return {
    totalMarks: round2(totalMarks),
    obtainedMarks: round2(obtainedMarks),
    percentage, status, correctCount, incorrectCount, unansweredCount, details,
  };
}

module.exports = { calculateExamResult };
