const validateRequest = (schema, property = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[property], {
    abortEarly: false,  // Don't stop at the first error; list all errors
    stripUnknown: true, // Don't include unknown fields
  });

  if (error) {
    const validationErr = new Error('Invalid request payload.');
    validationErr.statusCode = 400;
    validationErr.code = 'VALIDATION_ERROR';
    validationErr.details = error.details.map((d) => d.message);
    return next(validationErr);
  }

  // Since `req.query` can be salt-readable in Express 5, we only write to the `body`.
  if (property === 'body') {
    req.body = value;
  } else {
    req.validated = { ...(req.validated || {}), [property]: value };
  }

  return next();
};

module.exports = validateRequest;