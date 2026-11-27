const test = require('node:test');
const assert = require('node:assert/strict');
const { validateExamRules, checkPublishable } = require('../services/examService');

const good = { title: 'T', category: 'C', duration: 30, totalMarks: 10, passingMarks: 4, startTime: '2030-01-01T10:00:00Z', endTime: '2030-01-01T12:00:00Z' };
const fields = (d) => validateExamRules(d).map((e) => e.field);

test('valid exam has no errors', () => assert.deepEqual(validateExamRules(good), []));
test('empty title rejected', () => assert.ok(fields({ ...good, title: '  ' }).includes('title')));
test('duration must be a positive integer', () => {
  for (const d of [0, -5, 1.5, '30']) assert.ok(fields({ ...good, duration: d }).includes('duration'), String(d));
});
test('total marks must be > 0', () => assert.ok(fields({ ...good, totalMarks: 0 }).includes('totalMarks')));
test('passing marks cannot exceed total', () => assert.ok(fields({ ...good, passingMarks: 11 }).includes('passingMarks')));
test('passing equal to total is allowed', () => assert.deepEqual(fields({ ...good, passingMarks: 10 }), []));
test('end must be after start (equal rejected)', () => {
  assert.ok(fields({ ...good, endTime: good.startTime }).includes('endTime'));
  assert.ok(fields({ ...good, endTime: '2029-01-01T00:00:00Z' }).includes('endTime'));
});
test('publish check: marks must match and questions must exist', () => {
  assert.match(checkPublishable({ totalMarks: 10 }, []), /at least one/);
  assert.match(checkPublishable({ totalMarks: 10 }, [{ marks: 4 }]), /must match/);
  assert.equal(checkPublishable({ totalMarks: 10 }, [{ marks: 4 }, { marks: 6 }]), null);
});
