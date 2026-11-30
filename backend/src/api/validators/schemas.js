const Joi = require('joi');

const createUserSchema = Joi.object({
  username: Joi.string()
    .trim()
    .min(3)
    .max(30)
    .pattern(/^[a-zA-Z0-9_]+$/)
    .required()
    .messages({
      'string.pattern.base': 'username can only contain letters, numbers, and underscores.',
    }),
  displayName: Joi.string().trim().min(2).max(60).required(),
  bio: Joi.string().trim().max(160).allow('').optional().default(''),
});

const createPostSchema = Joi.object({
  authorId: Joi.number().integer().positive().required(),
  content: Joi.string().trim().min(1).max(280).required().messages({
    'string.empty': 'content cannot be empty.',
    'string.max': 'content must be at most 280 characters.',
  }),
});

const followSchema = Joi.object({
  followerId: Joi.number().integer().positive().required(),
  followingId: Joi.number()
    .integer()
    .positive()
    .invalid(Joi.ref('followerId'))
    .required()
    .messages({
      'any.invalid': 'Users cannot follow themselves.',
    }),
});

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const userIdParamSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
});

const feedQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  offset: Joi.number().integer().min(0).default(0),
});

module.exports = {
  createUserSchema,
  createPostSchema,
  followSchema,
  idParamSchema,
  userIdParamSchema,
  feedQuerySchema,
};