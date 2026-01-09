const jwt = require('jsonwebtoken');
const User = require('../models/User');
const JWT_SECRET = process.env.JWT_SECRET;

module.exports = async function authJwt(req, res, next) {
  const authHeader = req.header('Authorization');
  console.log(authHeader);
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ ok: false, message: 'Unauthorized', code: 'AUTH_401' });
  }
  const token = authHeader.replace('Bearer ', '');
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    console.log(payload);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ ok: false, message: 'Unauthorized', code: 'AUTH_401' });
    req.user = { id: user._id.toString(), phone: user.phone };
    next();
  } catch (err) {
    return res.status(401).json({ ok: false, message: 'Unauthorized', code: 'AUTH_401' });
  }
};
