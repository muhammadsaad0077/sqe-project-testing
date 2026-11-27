const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  statement: { type: String, required: [true, 'Question statement is required'], trim: true, maxlength: 1000 },
  options: {
    type: [String], required: true,
    validate: [
      { validator: (v) => Array.isArray(v) && v.length === 4 && v.every((o) => typeof o === 'string' && o.trim()), message: 'Exactly four non-empty options are required' },
      { validator: (v) => new Set(v.map((o) => o.trim())).size === v.length, message: 'Options must be distinct' },
    ],
  },
  correctAnswer: {
    type: String, required: [true, 'Correct answer is required'],
    validate: { validator: function (v) { return Array.isArray(this.options) && this.options.includes(v); }, message: 'Correct answer must match one of the options' },
  },
  marks: { type: Number, required: true, min: [0.01, 'Marks must be a positive number'] },
}, { timestamps: true });

module.exports = mongoose.model('Question', questionSchema);
