// Consistent JSON envelope: { success, message?, data? } or { success:false, message, errors? }
exports.ok = (res, data, message, status = 200) => {
  const body = { success: true };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
};
exports.created = (res, data, message) => exports.ok(res, data, message, 201);
