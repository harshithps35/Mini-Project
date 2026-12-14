function validate(schema) {
  return (req, res, next) => {
    try {
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: parsed.error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        });
      }
      req.body = parsed.data;
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = validate;
