const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/users/me
router.get('/me', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json(rows[0]);
  } catch (err) {
    console.error('Get profile error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// PUT /api/users/me
router.put('/me', verifyToken, async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body || {};
    const body = req.body || {};
    const hasName = Object.prototype.hasOwnProperty.call(body, 'name');
    const hasNewPassword = Object.prototype.hasOwnProperty.call(body, 'newPassword');

    if (!hasName && !hasNewPassword) {
      return res.status(400).json({ message: 'Nothing to update.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, name, email, password_hash, role FROM users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const user = rows[0];
    const updatedName = hasName ? String(name ?? '').trim() : user.name;
    if (hasName && !updatedName) {
      return res.status(400).json({ message: 'Name cannot be empty.' });
    }

    if (hasNewPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Current password is required to set a new password.' });
      }
      if (String(newPassword).length < 8) {
        return res.status(400).json({ message: 'New password must be at least 8 characters long.' });
      }

      const isMatch = await bcrypt.compare(String(currentPassword), user.password_hash);
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }

      const newHash = await bcrypt.hash(String(newPassword), 10);
      await pool.execute(
        'UPDATE users SET name = ?, password_hash = ? WHERE id = ?',
        [updatedName, newHash, req.user.id]
      );
    } else {
      await pool.execute(
        'UPDATE users SET name = ? WHERE id = ?',
        [updatedName, req.user.id]
      );
    }

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: {
        id: user.id,
        name: updatedName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Update profile error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
