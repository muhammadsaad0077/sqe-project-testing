// Usage: npm run seed            -> admin account only
//        npm run seed:demo       -> admin + demo students + sample exams
//        npm run seed:test       -> same as demo, against MONGO_URI_TEST
if (process.argv.includes('--test')) process.env.NODE_ENV = 'test';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const config = require('../config');
const connectDB = require('../config/db');
const User = require('../models/User');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');

const DAY = 24 * 60 * 60 * 1000;

async function upsertUser({ name, email, password, role }) {
  const hash = await bcrypt.hash(password, 10);
  return User.findOneAndUpdate({ email: email.toLowerCase() }, { name, password: hash, role }, { upsert: true, new: true, setDefaultsOnInsert: true });
}

const mcq = (statement, options, correct, marks = 2) => ({ statement, options, correctAnswer: correct, marks });

const DEMO_EXAMS = [
  {
    exam: { title: 'Web Fundamentals', description: 'HTML, CSS and HTTP basics.', category: 'Web Development', duration: 20, totalMarks: 10, passingMarks: 4, status: 'Published', startTime: new Date(Date.now() - DAY), endTime: new Date(Date.now() + 365 * DAY) },
    questions: [
      mcq('Which HTML tag creates a hyperlink?', ['<a>', '<link>', '<href>', '<url>'], '<a>'),
      mcq('Which HTTP status code means "Not Found"?', ['200', '301', '404', '500'], '404'),
      mcq('Which CSS property changes text colour?', ['font-style', 'color', 'text-decoration', 'background'], 'color'),
      mcq('Which HTTP method is normally used to create a resource?', ['GET', 'POST', 'HEAD', 'TRACE'], 'POST'),
      mcq('What does CSS stand for?', ['Computer Style Sheets', 'Creative Style System', 'Cascading Style Sheets', 'Colorful Style Sheets'], 'Cascading Style Sheets'),
    ],
  },
  {
    exam: { title: 'Software Testing Basics', description: 'Core testing terminology.', category: 'Software Quality', duration: 15, totalMarks: 6, passingMarks: 3, status: 'Published', startTime: new Date(Date.now() + 7 * DAY), endTime: new Date(Date.now() + 8 * DAY) },
    questions: [
      mcq('Which technique ignores internal code structure?', ['White-box testing', 'Black-box testing', 'Code review', 'Static analysis'], 'Black-box testing'),
      mcq('Boundary value analysis focuses on...', ['Loop counts', 'Edges of input ranges', 'Database size', 'UI colours'], 'Edges of input ranges'),
      mcq('Cyclomatic complexity measures...', ['Number of lines', 'Independent paths through code', 'Memory usage', 'Number of classes'], 'Independent paths through code'),
    ],
  },
  {
    exam: { title: 'Databases (draft)', description: 'Work in progress.', category: 'Databases', duration: 30, totalMarks: 10, passingMarks: 5, status: 'Draft', startTime: new Date(Date.now() + DAY), endTime: new Date(Date.now() + 2 * DAY) },
    questions: [mcq('Which is a NoSQL database?', ['PostgreSQL', 'MongoDB', 'MySQL', 'SQLite'], 'MongoDB', 5)],
  },
];

async function run() {
  if (!config.admin.email || !config.admin.password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  if (config.admin.password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  await connectDB();

  const admin = await upsertUser({ ...config.admin, role: 'admin' });
  console.log(`Admin ready: ${admin.email}`);

  if (process.argv.includes('--demo')) {
    await upsertUser({ name: 'Ayesha Khan', email: 'student1@exampro.test', password: 'Student@123', role: 'student' });
    await upsertUser({ name: 'Bilal Ahmed', email: 'student2@exampro.test', password: 'Student@123', role: 'student' });
    for (const { exam, questions } of DEMO_EXAMS) {
      const existing = await Exam.findOne({ title: exam.title });
      if (existing) {
        if (await Attempt.exists({ examId: existing._id })) { console.log(`Skipped (has attempts): ${exam.title}`); continue; }
        await Question.deleteMany({ examId: existing._id });
        await existing.deleteOne();
      }
      const created = await Exam.create({ ...exam, createdBy: admin._id });
      await Question.insertMany(questions.map((q) => ({ ...q, examId: created._id })));
      console.log(`Seeded exam: ${exam.title} (${exam.status})`);
    }
    console.log('Demo students: student1@exampro.test / student2@exampro.test, password Student@123');
  }
  await mongoose.disconnect();
}

run().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
