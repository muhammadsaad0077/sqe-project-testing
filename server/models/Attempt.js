const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  answers: [{
    _id: false,
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    selected: { type: String, required: true },
  }],
  startedAt: { type: Date, required: true, default: Date.now },
  deadline: { type: Date, required: true },
  submittedAt: { type: Date },
  totalMarks: { type: Number },
  passingMarks: { type: Number },
  obtainedMarks: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  result: { type: String, enum: ['Pass', 'Fail'] },
  status: { type: String, enum: ['in_progress', 'submitted', 'auto_submitted'], default: 'in_progress' },
});

// A student can have only one attempt per examination.
attemptSchema.index({ studentId: 1, examId: 1 }, { unique: true });
attemptSchema.index({ examId: 1 });

module.exports = mongoose.model('Attempt', attemptSchema);
