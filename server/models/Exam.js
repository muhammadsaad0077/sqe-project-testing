const mongoose = require('mongoose');

const STATUSES = ['Draft', 'Published', 'Closed'];

const examSchema = new mongoose.Schema({
  title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  category: { type: String, required: [true, 'Category is required'], trim: true, maxlength: 80 },
  duration: {
    type: Number, required: true, min: [1, 'Duration must be at least 1 minute'],
    validate: { validator: Number.isInteger, message: 'Duration must be a whole number of minutes' },
  },
  totalMarks: { type: Number, required: true, min: [0.01, 'Total marks must be greater than zero'] },
  passingMarks: { type: Number, required: true, min: [0, 'Passing marks cannot be negative'] },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  status: { type: String, enum: STATUSES, default: 'Draft' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

examSchema.index({ status: 1, startTime: 1 });

module.exports = mongoose.model('Exam', examSchema);
module.exports.STATUSES = STATUSES;
