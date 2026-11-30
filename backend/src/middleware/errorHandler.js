const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details || [];

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON in request body.';
  }
  // Sequelize unique constraint error (e.g., duplicate username or follow)
  else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'Resource already exists.';
    details = err.errors ? err.errors.map((e) => e.message) : [];
  }
  // Sequelize foreign key constraint error (e.g., non-existent authorId)
  else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 404;
    code = 'NOT_FOUND';
    message = 'Referenced resource was not found.';
  }
  // Sequelize model validation error
  else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Data validation failed.';
    details = err.errors ? err.errors.map((e) => e.message) : [];
  }

  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal server error.';
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
    },
    timestamp: new Date().toISOString(),
  });
};

module.exports = errorHandler;
