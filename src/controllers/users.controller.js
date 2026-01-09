const User = require('../models/User');
const response = require('../utils/response');
const { NotFoundError } = require('../utils/errors');

async function registerDeviceToken(req, res) {
  const { deviceToken } = req.validated;
  const userId = req.user.id;

  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('user_not_found');
  }

  // Update FCM token (replaces previous token)
  if (user.fcmToken !== deviceToken) {
    user.fcmToken = deviceToken;
    await user.save();
    console.log(`[DEVICE TOKEN] Updated FCM token for user ${userId}`);
  } else {
    console.log(`[DEVICE TOKEN] FCM token already set for user ${userId}`);
  }

  return response.success(res, {
    fcmToken: user.fcmToken,
  });
}

module.exports = {
  registerDeviceToken,
};
