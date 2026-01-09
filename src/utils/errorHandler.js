const response = require('./response');

module.exports = function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.name === 'ValidationError') {
    return response.fail(res, err.message, 400);
  }
  return response.fail(res, 'Internal Server Error', 500);
};
