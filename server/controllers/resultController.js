const Attempt = require('../models/Attempt');
const Question = require('../models/Question');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/respond');

const format = (a) => ({
  id: a._id,
  examId: a.examId && a.examId._id ? a.examId._id : a.examId,
  examTitle: a.examId && a.examId.title,
  studentId: a.studentId && a.studentId._id ? a.studentId._id : a.studentId,
  studentName: a.studentId && a.studentId.name,
  studentEmail: a.studentId && a.studentId.email,
  totalMarks: a.totalMarks,
  passingMarks: a.passingMarks,
  obtainedMarks: a.obtainedMarks,
  percentage: a.percentage,
  result: a.result,
  attemptStatus: a.status,
  submittedAt: a.submittedAt,
});
exports.formatResult = format;

exports.listResults = asyncHandler(async (req, res) => {
  const filter = { status: { $in: ['submitted', 'auto_submitted'] } };
  if (req.user.role === 'student') filter.studentId = req.user._id;
  else if (req.query.examId) filter.examId = req.query.examId;
  const attempts = await Attempt.find(filter)
    .populate('examId', 'title').populate('studentId', 'name email').sort({ submittedAt: -1 });
  ok(res, { results: attempts.map(format) });
});

exports.getResult = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.id).populate('examId', 'title').populate('studentId', 'name email');
  if (!attempt) throw ApiError.notFound('Result not found');
  const ownerId = attempt.studentId._id || attempt.studentId;
  if (req.user.role !== 'admin' && String(ownerId) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only view your own results');
  }
  if (attempt.status === 'in_progress') throw ApiError.notFound('Result not available until the examination is submitted');

  const questions = await Question.find({ examId: attempt.examId._id }).sort({ createdAt: 1, _id: 1 }).lean();
  const chosen = new Map(attempt.answers.map((a) => [String(a.questionId), a.selected]));
  const review = questions.map((q) => {
    const selected = chosen.has(String(q._id)) ? chosen.get(String(q._id)) : null;
    return {
      questionId: q._id, statement: q.statement, options: q.options, marks: q.marks,
      selected, correctAnswer: q.correctAnswer,
      outcome: selected === null ? 'unanswered' : selected === q.correctAnswer ? 'correct' : 'incorrect',
    };
  });
  ok(res, { result: format(attempt), review });
});
