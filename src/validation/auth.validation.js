// @ts-nocheck
const { z } = require('zod');
const { normalizeString, phoneSchema } = require('./common.validation');

const registerSchema = z
  .object({
    name: z.preprocess(normalizeString, z.string().min(1)),
    phone: phoneSchema,
    password: z.preprocess(normalizeString, z.string().min(6)),
  })
  .strict();

const loginSchema = z
  .object({
    phone: phoneSchema,
    password: z.preprocess(normalizeString, z.string().min(6)),
  })
  .strict();

const refreshSchema = z
  .object({
    refreshToken: z.preprocess(normalizeString, z.string().min(1)),
  })
  .strict();

const logoutSchema = z
  .object({
    refreshToken: z.preprocess(normalizeString, z.string().min(1)),
  })
  .strict();

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
};
