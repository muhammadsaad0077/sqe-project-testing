const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const ApiError = require('../utils/ApiError');
const config = require('../config');
const { calculateExamResult } = require('./resultService');

// Students never receive correctAnswer.
const toStudentQuestion = (q) => ({ _id: q._id, statement: q.statement, options: q.options, marks: q.marks });
const loadQuestions = (examId) => Question.find({ examId }).sort({ createdAt: 1, _id: 1 }).lean();

function sessionPayload(attempt, exam, questions) {
  return {
    attempt: {
      id: attempt._id,
      startedAt: attempt.startedAt,
      deadline: attempt.deadline,
      serverTime: new Date(),
      answers: attempt.answers,
    },
    exam: { id: exam._id, title: exam.title, duration: exam.duration, totalMarks: exam.totalMarks },
    questions: questions.map(toStudentQuestion),
  };
}

async function filterValidAnswers(examId, answers) {
  const questions = await Question.find({ examId }).lean();
  const byId = new Map(questions.map((q) => [String(q._id), q]));
  return (answers || []).filter((a) => {
    const q = byId.get(String(a.questionId));
    return q && q.options.includes(a.selected);
  });
}

/** Grades and persists an attempt exactly once (atomic claim of the in_progress state). */
async function finalizeAttempt(attempt, exam, answers, status) {
  const questions = await loadQuestions(exam._id);
  const result = calculateExamResult(questions, answers, exam.passingMarks);
  const cleanAnswers = result.details
    .filter((d) => d.selected !== null)
    .map((d) => ({ questionId: d.questionId, selected: d.selected }));

  const updated = await Attempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        answers: cleanAnswers, status, submittedAt: new Date(),
        totalMarks: result.totalMarks, passingMarks: exam.passingMarks,
        obtainedMarks: result.obtainedMarks, percentage: result.percentage, result: result.status,
      },
    },
    { new: true },
  );
  if (!updated) throw ApiError.conflict('This examination has already been submitted');
  return updated;
}

const isPastDeadline = (attempt) => Date.now() > attempt.deadline.getTime() + config.submitGraceMs;

async function resumeOrReject(attempt, exam) {
  if (attempt.status !== 'in_progress') throw ApiError.conflict('You have already attempted this examination');
  if (isPastDeadline(attempt)) {
    await finalizeAttempt(attempt, exam, attempt.answers, 'auto_submitted');
    throw ApiError.conflict('Your time for this examination has expired and it was submitted automatically');
  }
  return sessionPayload(attempt, exam, await loadQuestions(exam._id));
}

async function startAttempt(student, examId) {
  const exam = await Exam.findById(examId);
  if (!exam || exam.status === 'Draft') throw ApiError.notFound('Examination not found');
  if (exam.status === 'Closed') throw ApiError.forbidden('This examination is closed');

  const existing = await Attempt.findOne({ studentId: student._id, examId });
  if (existing) return resumeOrReject(existing, exam);

  const now = new Date();
  if (now < exam.startTime) throw ApiError.forbidden('This examination has not started yet');
  if (now > exam.endTime) throw ApiError.forbidden('This examination has ended');

  const questions = await loadQuestions(examId);
  if (!questions.length) throw ApiError.conflict('This examination has no questions');

  try {
    const attempt = await Attempt.create({
      studentId: student._id, examId, startedAt: now,
      deadline: new Date(now.getTime() + exam.duration * 60000),
    });
    return sessionPayload(attempt, exam, questions);
  } catch (err) {
    if (err.code === 11000) { // concurrent duplicate start: fall back to the existing attempt
      const again = await Attempt.findOne({ studentId: student._id, examId });
      if (again) return resumeOrReject(again, exam);
    }
    throw err;
  }
}

async function loadOwnAttempt(student, attemptId) {
  const attempt = await Attempt.findById(attemptId);
  if (!attempt || String(attempt.studentId) !== String(student._id)) throw ApiError.notFound('Attempt not found');
  return attempt;
}

async function saveProgress(student, attemptId, answers) {
  const attempt = await loadOwnAttempt(student, attemptId);
  if (attempt.status !== 'in_progress') throw ApiError.conflict('This examination has already been submitted');
  if (isPastDeadline(attempt)) throw ApiError.conflict('Time has expired');
  attempt.answers = await filterValidAnswers(attempt.examId, answers);
  await attempt.save();
  return { saved: attempt.answers.length };
}

async function submitAttempt(student, attemptId, answers) {
  const attempt = await loadOwnAttempt(student, attemptId);
  if (attempt.status !== 'in_progress') throw ApiError.conflict('This examination has already been submitted');
  const exam = await Exam.findById(attempt.examId);

  // Server-side timing: a late submission is graded only on answers saved before the deadline.
  const late = isPastDeadline(attempt);
  const source = late ? attempt.answers : await filterValidAnswers(attempt.examId, answers);
  return finalizeAttempt(attempt, exam, source, late ? 'auto_submitted' : 'submitted');
}

module.exports = { startAttempt, saveProgress, submitAttempt };
