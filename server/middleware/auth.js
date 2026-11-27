const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (e) {
    throw ApiError.unauthorized('Invalid or expired token');
  }
  const user = await User.findById(payload.id);
  if (!user) throw ApiError.unauthorized('User no longer exists');
  req.user = user;
  next();
});

exports.adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') return next(ApiError.forbidden('Admin access required'));
  next();
};

exports.studentOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'student') return next(ApiError.forbidden('Student access required'));
  next();
};
