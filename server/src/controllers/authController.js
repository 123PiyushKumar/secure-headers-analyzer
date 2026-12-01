const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { signAccessToken, signRefreshToken } = require('../middleware/auth');
const { recordAudit } = require('../middleware/audit');

const BCRYPT_ROUNDS = 12;

async function register(req, res, next) {
  try {
    const { name, email, password } = req.validatedBody;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    // First registered account can optionally be elevated by seed/admin; self-signup defaults to viewer
    const userCount = await User.countDocuments();
    const role = userCount === 0 ? 'admin' : 'viewer';

    const user = await User.create({ name, email, passwordHash, role });
    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    await recordAudit({ userId: user._id, action: 'AUTH_REGISTER', target: email, ip: req.ip });

    return res.status(201).json({
      token,
      refreshToken,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    await recordAudit({ userId: user._id, action: 'AUTH_LOGIN', target: email, ip: req.ip });

    return res.json({
      token,
      refreshToken,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res) {
  try {
    const { refreshToken } = req.validatedBody;
    const payload = jwt.verify(refreshToken, env.jwtRefreshSecret);
    if (payload.type !== 'refresh') {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    return res.json({
      token: signAccessToken(user),
      refreshToken: signRefreshToken(user)
    });
  } catch {
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
}

async function me(req, res) {
  return res.json({ user: req.user });
}

module.exports = {
  register,
  login,
  refresh,
  me
};
