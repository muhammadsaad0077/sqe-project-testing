const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw ApiError.conflict('An account with this email already exists');
  const hash = await bcrypt.hash(password, 10);
  // Public registration always creates students; role in the body is ignored.
  const user = await User.create({ name, email, password: hash, role: 'student' });
  created(res, { user: publicUser(user) }, 'Registration successful');
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  const valid = user && (await bcrypt.compare(password, user.password));
  if (!valid) throw ApiError.unauthorized('Invalid email or password');
  const token = jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  ok(res, { token, user: publicUser(user) }, 'Login successful');
});

exports.me = asyncHandler(async (req, res) => ok(res, { user: publicUser(req.user) }));
