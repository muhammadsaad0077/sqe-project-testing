const EPS = 1e-9;

/** Validates exam business rules on a complete exam-like object. Returns [{field,message}]. */
function validateExamRules(d) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  if (typeof d.title !== 'string' || !d.title.trim()) add('title', 'Examination title is required');
  if (typeof d.category !== 'string' || !d.category.trim()) add('category', 'Subject/category is required');
  if (!Number.isInteger(d.duration) || d.duration <= 0) add('duration', 'Duration must be a positive integer');
  if (typeof d.totalMarks !== 'number' || !(d.totalMarks > 0)) add('totalMarks', 'Total marks must be greater than zero');
  if (typeof d.passingMarks !== 'number' || d.passingMarks < 0) {
    add('passingMarks', 'Passing marks must be zero or more');
  } else if (d.totalMarks > 0 && d.passingMarks > d.totalMarks) {
    add('passingMarks', 'Passing marks cannot exceed total marks');
  }

  const start = new Date(d.startTime);
  const end = new Date(d.endTime);
  if (Number.isNaN(start.getTime())) add('startTime', 'Start date and time is invalid');
  if (Number.isNaN(end.getTime())) add('endTime', 'End date and time is invalid');
  if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start) {
    add('endTime', 'End time must be later than start time');
  }
  return errors;
}

/** Returns an error message if an exam cannot be published, otherwise null. */
function checkPublishable(exam, questions) {
  if (!questions.length) return 'Add at least one question before publishing';
  const sum = questions.reduce((s, q) => s + q.marks, 0);
  if (Math.abs(sum - exam.totalMarks) > EPS) {
    return `Question marks total ${sum} but the examination total is ${exam.totalMarks}. They must match before publishing`;
  }
  return null;
}

module.exports = { validateExamRules, checkPublishable };
