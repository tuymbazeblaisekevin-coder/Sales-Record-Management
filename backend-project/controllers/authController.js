const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Please provide username and password' });
    }

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        _id: user._id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        hasSecurityQuestion: !!user.securityQuestion,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register user — does NOT auto-login, user must log in manually
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { username, password, fullName, role, securityQuestion, securityAnswer } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    const existingUser = await User.findOne({ username: username.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Username already exists' });
    }

    const user = await User.create({
      username: username.toLowerCase(),
      password,
      fullName: fullName || '',
      role: role || 'sales_officer',
      securityQuestion: securityQuestion || null,
      securityAnswer: securityAnswer || null,
    });

    // Return success but NO token — user must log in separately
    res.status(201).json({
      success: true,
      message: 'Account created successfully. Please log in.',
      data: {
        _id: user._id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password -securityAnswer');
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (admin only)
// @route   GET /api/auth/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password -securityAnswer').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    next(error);
  }
};

// @desc    Set / update security question and answer
// @route   PUT /api/auth/security-question
// @access  Private
const setSecurityQuestion = async (req, res, next) => {
  try {
    const { securityQuestion, securityAnswer } = req.body;

    if (!securityQuestion || !securityAnswer) {
      return res.status(400).json({ success: false, message: 'Security question and answer are required' });
    }

    if (securityAnswer.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Security answer must be at least 2 characters' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.securityQuestion = securityQuestion.trim();
    user.securityAnswer = securityAnswer; // will be hashed by pre-save hook
    await user.save();

    res.json({ success: true, message: 'Security question set successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get security question for a username (for forgot-password flow)
// @route   GET /api/auth/security-question/:username
// @access  Public
const getSecurityQuestion = async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Username not found' });
    }
    if (!user.securityQuestion) {
      return res.status(400).json({ success: false, message: 'No security question set for this account' });
    }

    res.json({ success: true, data: { securityQuestion: user.securityQuestion } });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify security answer and reset password
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { username, securityAnswer, newPassword } = req.body;

    if (!username || !securityAnswer || !newPassword) {
      return res.status(400).json({ success: false, message: 'Username, security answer, and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Username not found' });
    }

    if (!user.securityAnswer) {
      return res.status(400).json({ success: false, message: 'No security question set for this account' });
    }

    const isMatch = await user.matchSecurityAnswer(securityAnswer);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect security answer' });
    }

    user.password = newPassword; // will be hashed by pre-save hook
    await user.save();

    res.json({ success: true, message: 'Password reset successfully. Please log in with your new password.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Change own password (when logged in)
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id);
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user (admin only)
// @route   PUT /api/auth/users/:id
// @access  Private/Admin
const updateUser = async (req, res, next) => {
  try {
    const { fullName, role, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Prevent admin from deactivating themselves
    if (req.user._id.toString() === req.params.id && isActive === false) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
    }

    if (fullName !== undefined) user.fullName = fullName.trim();
    if (role !== undefined)     user.role = role;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();
    const updated = await User.findById(user._id).select('-password -securityAnswer');
    res.json({ success: true, message: 'User updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user (admin only — cannot delete self)
// @route   DELETE /api/auth/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset a user's password (admin only)
// @route   PUT /api/auth/users/:id/reset-password
// @access  Private/Admin
const adminResetUserPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: `Password reset for ${user.username}` });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, register, getMe, getUsers, updateUser, deleteUser, adminResetUserPassword, setSecurityQuestion, getSecurityQuestion, resetPassword, changePassword };
