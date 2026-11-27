const Exam = require('../models/Exam');
const Question = require('../models/Question');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');

// Questions can only be changed while the examination is a Draft; this keeps published papers stable.
function assertDraft(exam) {
  if (exam.status !== 'Draft') {
    throw ApiError.conflict('Questions can only be changed while the examination is a Draft. Move it back to Draft first');
  }
}

const pick = (b) => ({ statement: b.statement, options: b.options, correctAnswer: b.correctAnswer, marks: b.marks });

exports.createQuestion = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.examId);
  if (!exam) throw ApiError.notFound('Examination not found');
  assertDraft(exam);
  const question = await Question.create({ ...pick(req.body), examId: exam._id });
  created(res, { question }, 'Question added');
});

exports.listQuestions = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.examId);
  if (!exam) throw ApiError.notFound('Examination not found');
  const questions = await Question.find({ examId: exam._id }).sort({ createdAt: 1, _id: 1 });
  ok(res, { questions, totalMarks: questions.reduce((s, q) => s + q.marks, 0) });
});

exports.updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) throw ApiError.notFound('Question not found');
  assertDraft(await Exam.findById(question.examId));
  Object.assign(question, pick(req.body));
  await question.save();
  ok(res, { question }, 'Question updated');
});

exports.deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) throw ApiError.notFound('Question not found');
  assertDraft(await Exam.findById(question.examId));
  await question.deleteOne();
  ok(res, undefined, 'Question deleted');
});
