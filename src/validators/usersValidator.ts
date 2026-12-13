import Joi from 'joi';

export const userIdParamSchema = Joi.object({
  id: Joi.string()
    .trim()
    .pattern(/^[a-z0-9]{20,32}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid user ID format',
    }),
});
