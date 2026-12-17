function notFound(req, res) {
  res.status(404).json({ error: 'The requested resource was not found.' });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const databaseStatus = {
    ORDER_INVALID: 400,
    ERR_SQLITE_CONSTRAINT_UNIQUE: 409,
    ERR_SQLITE_CONSTRAINT_PRIMARYKEY: 409,
    ERR_SQLITE_CONSTRAINT_FOREIGNKEY: 409,
    ERR_SQLITE_CONSTRAINT_CHECK: 400,
    ERR_SQLITE_CONSTRAINT_NOTNULL: 400
  }[error.code];
  const uploadStatus = error.name === 'MulterError'
    ? error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    : undefined;
  const status = Number.isInteger(error.status) ? error.status : uploadStatus || databaseStatus || 500;
  if (status >= 500) console.error(error);
  const databaseMessage = {
    ORDER_INVALID: 'The order details are invalid or one of the selected items is unavailable.',
    ERR_SQLITE_CONSTRAINT_UNIQUE: 'A record with the same name or identifier already exists.',
    ERR_SQLITE_CONSTRAINT_PRIMARYKEY: 'A record with the same name or identifier already exists.',
    ERR_SQLITE_CONSTRAINT_FOREIGNKEY: 'This record is still in use and cannot be removed.',
    ERR_SQLITE_CONSTRAINT_CHECK: 'One or more values do not meet the required constraints.',
    ERR_SQLITE_CONSTRAINT_NOTNULL: 'A required value is missing.'
  }[error.code];
  res.status(status).json({
    error: databaseStatus ? databaseMessage : status >= 500 ? 'An unexpected server error occurred.' :
      error.name === 'MulterError'
        ? uploadStatus === 413 ? 'Image uploads are limited to 5 MB.' : 'The uploaded file could not be accepted.'
        : error.message
  });
}

module.exports = { notFound, errorHandler };
