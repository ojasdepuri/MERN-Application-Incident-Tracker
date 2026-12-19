const Joi = require("joi");

const username = Joi.string()
  .trim()
  .lowercase()
  .min(3)
  .max(32)
  .pattern(/^[a-z0-9][a-z0-9._-]*$/)
  .required();

const password = Joi.string()
  .min(8)
  .max(72)
  .custom((value, helpers) => {
    if (Buffer.byteLength(value, "utf8") > 72) {
      return helpers.error("string.max");
    }
    return value;
  })
  .required();

const register = Joi.object({ username, password }).unknown(false);
const login = Joi.object({ username, password }).unknown(false);

module.exports = { register, login };
