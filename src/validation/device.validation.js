const { z } = require('zod');

const deviceTokenSchema = z
  .object({
    deviceToken: z.string().min(1).max(300).trim(),
  })
  .strict();

module.exports = {
  deviceTokenSchema,
};
