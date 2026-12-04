// One place that turns any error into a consistent JSON response
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => (e.name === 'CastError' ? `Invalid value for ${e.path}` : e.message))
      .join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path === '_id' ? 'student id' : err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A student with this ${field} already exists`;
  } else if (err.type === 'entity.parse.failed') {
    message = 'Request body is not valid JSON';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong';
  }

  res.status(status).json({ success: false, message });
}

module.exports = errorHandler;
