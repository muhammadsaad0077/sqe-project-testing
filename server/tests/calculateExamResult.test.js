const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateExamResult } = require('../services/resultService');

const Q = [
  { _id: 'q1', correctAnswer: 'A', marks: 2 },
  { _id: 'q2', correctAnswer: 'B', marks: 3 },
  { _id: 'q3', correctAnswer: 'C', marks: 5 },
];

test('all correct -> full marks and Pass', () => {
  const r = calculateExamResult(Q, [{ questionId: 'q1', selected: 'A' }, { questionId: 'q2', selected: 'B' }, { questionId: 'q3', selected: 'C' }], 5);
  assert.equal(r.obtainedMarks, 10); assert.equal(r.percentage, 100); assert.equal(r.status, 'Pass'); assert.equal(r.correctCount, 3);
});
test('unanswered and wrong answers earn zero', () => {
  const r = calculateExamResult(Q, [{ questionId: 'q1', selected: 'X' }], 1);
  assert.equal(r.obtainedMarks, 0); assert.equal(r.incorrectCount, 1); assert.equal(r.unansweredCount, 2); assert.equal(r.status, 'Fail');
});
test('boundary: obtained equals passing marks -> Pass', () => {
  const r = calculateExamResult(Q, [{ questionId: 'q3', selected: 'C' }], 5);
  assert.equal(r.status, 'Pass');
});
test('boundary: one mark below passing -> Fail', () => {
  const r = calculateExamResult(Q, [{ questionId: 'q1', selected: 'A' }, { questionId: 'q2', selected: 'B' }], 6);
  assert.equal(r.obtainedMarks, 5); assert.equal(r.status, 'Fail');
});
test('percentage is rounded to two decimals', () => {
  const r = calculateExamResult([{ _id: 'a', correctAnswer: 'A', marks: 1 }, { _id: 'b', correctAnswer: 'A', marks: 1 }, { _id: 'c', correctAnswer: 'A', marks: 1 }], [{ questionId: 'a', selected: 'A' }]);
  assert.equal(r.percentage, 33.33);
});
test('null answers and empty questions are handled', () => {
  assert.equal(calculateExamResult(Q, null, 0).unansweredCount, 3);
  const empty = calculateExamResult([], [], 0);
  assert.equal(empty.percentage, 0); assert.equal(empty.status, 'Fail');
});
test('blank selected value counts as unanswered; duplicate answers: last wins', () => {
  const r = calculateExamResult(Q, [{ questionId: 'q1', selected: '' }, { questionId: 'q2', selected: 'A' }, { questionId: 'q2', selected: 'B' }], 0);
  assert.equal(r.unansweredCount, 2); assert.equal(r.obtainedMarks, 3);
});
test('invalid input types throw', () => {
  assert.throws(() => calculateExamResult(null, []), TypeError);
  assert.throws(() => calculateExamResult(Q, 'abc'), TypeError);
});
