const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const { validateExamRules, checkPublishable } = require('../services/examService');

const EDITABLE = ['title', 'description', 'category', 'duration', 'totalMarks', 'passingMarks', 'startTime', 'endTime'];
const LOCKED_WITH_ATTEMPTS = ['duration', 'totalMarks', 'passingMarks'];

async function withCounts(exams) {
  const ids = exams.map((e) => e._id);
  const [qs, as] = await Promise.all([
    Question.aggregate([{ $match: { examId: { $in: ids } } }, { $group: { _id: '$examId', count: { $sum: 1 }, marks: { $sum: '$marks' } } }]),
    Attempt.aggregate([{ $match: { examId: { $in: ids } } }, { $group: { _id: '$examId', count: { $sum: 1 } } }]),
  ]);
  const qMap = new Map(qs.map((q) => [String(q._id), q]));
  const aMap = new Map(as.map((a) => [String(a._id), a.count]));
  return exams.map((e) => {
    const obj = e.toObject ? e.toObject() : e;
    const q = qMap.get(String(e._id));
    return { ...obj, questionCount: q ? q.count : 0, questionMarks: q ? q.marks : 0, attemptCount: aMap.get(String(e._id)) || 0 };
  });
}

exports.createExam = asyncHandler(async (req, res) => {
  const data = {};
  EDITABLE.forEach((f) => { if (req.body[f] !== undefined) data[f] = req.body[f]; });
  if (req.body.status && req.body.status !== 'Draft') throw ApiError.badRequest('New examinations must start as Draft');
  const errors = validateExamRules(data);
  if (errors.length) throw ApiError.badRequest(errors[0].message, errors);
  const exam = await Exam.create({ ...data, status: 'Draft', createdBy: req.user._id });
  created(res, { exam }, 'Examination created');
});

exports.listExams = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { status: 'Published' };
  const exams = await Exam.find(filter).sort({ createdAt: -1 });
  ok(res, { exams: await withCounts(exams) });
});

exports.getExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam || (req.user.role !== 'admin' && exam.status !== 'Published')) throw ApiError.notFound('Examination not found');
  const [withData] = await withCounts([exam]);
  ok(res, { exam: withData });
});

exports.updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) throw ApiError.notFound('Examination not found');

  const attemptCount = await Attempt.countDocuments({ examId: exam._id });
  const merged = exam.toObject();
  EDITABLE.forEach((f) => { if (req.body[f] !== undefined) merged[f] = req.body[f]; });

  if (attemptCount > 0) {
    const touched = LOCKED_WITH_ATTEMPTS.filter((f) => req.body[f] !== undefined && String(req.body[f]) !== String(exam[f]));
    if (touched.length) throw ApiError.conflict(`Cannot change ${touched.join(', ')} because students have already attempted this examination`);
  }

  const errors = validateExamRules(merged);
  if (errors.length) throw ApiError.badRequest(errors[0].message, errors);

  const newStatus = req.body.status || exam.status;
  if (newStatus === 'Draft' && exam.status !== 'Draft' && attemptCount > 0) {
    throw ApiError.conflict('Cannot move an examination with attempts back to Draft');
  }
  if (newStatus === 'Published' && exam.status !== 'Published') {
    const questions = await Question.find({ examId: exam._id }).lean();
    const problem = checkPublishable(merged, questions);
    if (problem) throw ApiError.badRequest(problem);
  }
  if (newStatus === 'Published' && exam.status === 'Published' && (req.body.totalMarks !== undefined)) {
    const questions = await Question.find({ examId: exam._id }).lean();
    const problem = checkPublishable(merged, questions);
    if (problem) throw ApiError.badRequest(problem);
  }

  EDITABLE.forEach((f) => { exam[f] = merged[f]; });
  exam.status = newStatus;
  await exam.save();
  ok(res, { exam }, 'Examination updated');
});

exports.deleteExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) throw ApiError.notFound('Examination not found');
  if (await Attempt.exists({ examId: exam._id })) {
    throw ApiError.conflict('Cannot delete an examination that has existing attempts');
  }
  await Question.deleteMany({ examId: exam._id });
  await exam.deleteOne();
  ok(res, undefined, 'Examination deleted');
});
