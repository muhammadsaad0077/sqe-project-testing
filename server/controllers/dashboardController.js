const Exam = require('../models/Exam');
const User = require('../models/User');
const Attempt = require('../models/Attempt');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/respond');
const { formatResult } = require('./resultController');

exports.adminStats = asyncHandler(async (req, res) => {
  const [totalExams, totalStudents, totalAttempts, recentExams] = await Promise.all([
    Exam.countDocuments(),
    User.countDocuments({ role: 'student' }),
    Attempt.countDocuments({ status: { $ne: 'in_progress' } }),
    Exam.find().sort({ createdAt: -1 }).limit(5),
  ]);
  ok(res, { totalExams, totalStudents, totalAttempts, recentExams });
});

exports.studentOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const [exams, attempts] = await Promise.all([
    Exam.find({ status: 'Published' }).sort({ startTime: 1 }),
    Attempt.find({ studentId: req.user._id }).populate('examId', 'title'),
  ]);
  const byExam = new Map(attempts.map((a) => [String(a.examId._id || a.examId), a]));

  const available = [];
  const upcoming = [];
  const completed = [];
  for (const exam of exams) {
    const attempt = byExam.get(String(exam._id));
    const item = { ...exam.toObject(), attemptStatus: attempt ? attempt.status : null, attemptId: attempt ? attempt._id : null };
    if (attempt && attempt.status !== 'in_progress') completed.push(item);
    else if (attempt) available.push(item); // in progress: can resume
    else if (now < exam.startTime) upcoming.push(item);
    else if (now <= exam.endTime) available.push(item);
  }
  const results = attempts
    .filter((a) => a.status !== 'in_progress')
    .sort((a, b) => b.submittedAt - a.submittedAt)
    .map((a) => formatResult({ ...a.toObject(), examId: a.examId, studentId: req.user }));
  ok(res, { available, upcoming, completed, results });
});
