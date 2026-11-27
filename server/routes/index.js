const router = require('express').Router();
const { protect, adminOnly, studentOnly } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../middleware/validators');
const auth = require('../controllers/authController');
const exams = require('../controllers/examController');
const questions = require('../controllers/questionController');
const attempts = require('../controllers/attemptController');
const results = require('../controllers/resultController');
const dashboard = require('../controllers/dashboardController');

router.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));

// Authentication
router.post('/auth/register', v.register, validate, auth.register);
router.post('/auth/login', v.login, validate, auth.login);
router.get('/auth/me', protect, auth.me);

// Dashboards
router.get('/dashboard/admin', protect, adminOnly, dashboard.adminStats);
router.get('/dashboard/student', protect, studentOnly, dashboard.studentOverview);

// Examinations
router.post('/exams', protect, adminOnly, v.createExam, validate, exams.createExam);
router.get('/exams', protect, exams.listExams);
router.get('/exams/:id', protect, v.validId('id'), validate, exams.getExam);
router.put('/exams/:id', protect, adminOnly, v.validId('id'), v.updateExam, validate, exams.updateExam);
router.delete('/exams/:id', protect, adminOnly, v.validId('id'), validate, exams.deleteExam);

// Questions (admin only; students receive questions only through /start)
router.post('/exams/:examId/questions', protect, adminOnly, v.validId('examId'), v.question, validate, questions.createQuestion);
router.get('/exams/:examId/questions', protect, adminOnly, v.validId('examId'), validate, questions.listQuestions);
router.put('/questions/:id', protect, adminOnly, v.validId('id'), v.question, validate, questions.updateQuestion);
router.delete('/questions/:id', protect, adminOnly, v.validId('id'), validate, questions.deleteQuestion);

// Attempts
router.post('/exams/:examId/start', protect, studentOnly, v.validId('examId'), validate, attempts.start);
router.put('/attempts/:attemptId/answers', protect, studentOnly, v.validId('attemptId'), v.answers, validate, attempts.saveAnswers);
router.post('/attempts/:attemptId/submit', protect, studentOnly, v.validId('attemptId'), v.answers, validate, attempts.submit);

// Results
router.get('/results', protect, v.validExamIdQuery, validate, results.listResults);
router.get('/results/:id', protect, v.validId('id'), validate, results.getResult);

module.exports = router;
