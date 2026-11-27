const { body, param, query } = require('express-validator');

const mongoId = (name, loc = param) => loc(name).isMongoId().withMessage('Invalid identifier');
exports.validId = (name = 'id') => [mongoId(name)];
exports.validExamIdQuery = [query('examId').optional().isMongoId().withMessage('Invalid examId')];

exports.register = [
  body('name').isString().trim().notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 80 }).withMessage('Full name must be 2-80 characters'),
  body('email').isString().withMessage('Email is required').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Email format is invalid').customSanitizer((v) => v.toLowerCase()),
  body('password').isString().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('confirmPassword').isString().withMessage('Confirm password is required')
    .custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match'),
];

exports.login = [
  body('email').isString().withMessage('Email is required').trim().notEmpty().withMessage('Email is required')
    .customSanitizer((v) => v.toLowerCase()),
  body('password').isString().withMessage('Password is required').notEmpty().withMessage('Password is required'),
];

const examFields = (partial) => {
  const opt = (chain) => (partial ? chain.optional() : chain);
  return [
    opt(body('title')).isString().trim().notEmpty().withMessage('Examination title is required').isLength({ max: 150 }).withMessage('Title is too long'),
    body('description').optional({ nullable: true }).isString().withMessage('Description must be text').isLength({ max: 2000 }).withMessage('Description is too long'),
    opt(body('category')).isString().trim().notEmpty().withMessage('Subject/category is required'),
    opt(body('duration')).isInt({ min: 1 }).withMessage('Duration must be a positive integer').toInt(),
    opt(body('totalMarks')).isFloat({ gt: 0 }).withMessage('Total marks must be greater than zero').toFloat(),
    opt(body('passingMarks')).isFloat({ min: 0 }).withMessage('Passing marks must be zero or more').toFloat(),
    opt(body('startTime')).isISO8601().withMessage('Start date and time is invalid'),
    opt(body('endTime')).isISO8601().withMessage('End date and time is invalid'),
    body('status').optional().isIn(['Draft', 'Published', 'Closed']).withMessage('Status must be Draft, Published or Closed'),
  ];
};
exports.createExam = examFields(false);
exports.updateExam = examFields(true);

exports.question = [
  body('statement').isString().trim().notEmpty().withMessage('Question statement is required')
    .isLength({ max: 1000 }).withMessage('Question statement is too long'),
  body('options').isArray({ min: 4, max: 4 }).withMessage('Exactly four options are required'),
  body('options.*').isString().trim().notEmpty().withMessage('All four options must be provided'),
  body('options').custom((v) => new Set(v).size === v.length).withMessage('Options must be distinct'),
  body('correctAnswer').isString().trim().notEmpty().withMessage('Correct answer is required')
    .custom((v, { req }) => Array.isArray(req.body.options) && req.body.options.includes(v))
    .withMessage('Correct answer must match one of the four options'),
  body('marks').isFloat({ gt: 0 }).withMessage('Marks must be a positive number').toFloat(),
];

exports.answers = [
  body('answers').optional().isArray().withMessage('Answers must be a list'),
  body('answers.*.questionId').isMongoId().withMessage('Invalid question id'),
  body('answers.*.selected').isString().withMessage('Selected answer must be text'),
];
