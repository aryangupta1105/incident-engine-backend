// @ts-nocheck
const { z } = require('zod');
const { objectIdSchema, normalizeString } = require('./common.validation');

const notificationIdParamSchema = z
  .object({
    notificationId: objectIdSchema,
  })
  .strict();

const pushTokenSchema = z
  .object({
    fcmToken: z.preprocess(normalizeString, z.string().min(1)),
  })
  .strict();

module.exports = {
  notificationIdParamSchema,
  pushTokenSchema,
};
