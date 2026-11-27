const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const attemptService = require('../services/attemptService');

exports.start = asyncHandler(async (req, res) => {
  const session = await attemptService.startAttempt(req.user, req.params.examId);
  ok(res, session, 'Examination started');
});

exports.saveAnswers = asyncHandler(async (req, res) => {
  ok(res, await attemptService.saveProgress(req.user, req.params.attemptId, req.body.answers));
});

exports.submit = asyncHandler(async (req, res) => {
  const attempt = await attemptService.submitAttempt(req.user, req.params.attemptId, req.body.answers);
  ok(res, { resultId: attempt._id, status: attempt.status }, 'Examination submitted');
});
