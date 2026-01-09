const { v4: uuidv4 } = require('uuid');

function success(res, data, meta, statusCode = 200) {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}

function error(res, { code = 'ERROR', message = 'Error', details, statusCode = 500 }) {
  const requestId = uuidv4();
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
      requestId,
    },
  });
}

module.exports = { success, error };
