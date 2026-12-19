const AppError = require("../utils/AppError");

function validate(schema, property = "body") {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      const errors = error.details.map(({ path, message }) => ({
        field: path.join("."),
        message,
      }));
      return next(new AppError("Request validation failed", 400, errors));
    }

    if (property === "query") {
      req.validatedQuery = value;
    } else {
      req[property] = value;
    }
    return next();
  };
}

module.exports = validate;
