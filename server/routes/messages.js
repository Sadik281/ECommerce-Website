const express = require('express');
const pool = require('../db');
// server/middleware/auth.js exports verifyToken (equivalent to requireAuth)
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// POST /api/messages (authenticated users)
router.post('/', verifyToken, async (req, res) => {
  try {
    const { receiver_id, body, product_id, order_id } = req.body || {};

    const receiverId = parsePositiveInt(receiver_id);
    if (!receiverId) {
      return res.status(400).json({ message: 'Valid receiver_id is required.' });
    }

    const messageBody = body ? String(body).trim() : '';
    if (!messageBody) {
      return res.status(400).json({ message: 'Message body is required.' });
    }

    let productId = null;
    if (product_id !== undefined && product_id !== null && product_id !== '') {
      productId = parsePositiveInt(product_id);
      if (!productId) {
        return res.status(400).json({ message: 'Invalid product_id.' });
      }
    }

    let orderId = null;
    if (order_id !== undefined && order_id !== null && order_id !== '') {
      orderId = parsePositiveInt(order_id);
      if (!orderId) {
        return res.status(400).json({ message: 'Invalid order_id.' });
      }
    }

    // Ensure receiver exists
    const [users] = await pool.execute(
      'SELECT id FROM users WHERE id = ?',
      [receiverId]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'Receiver not found.' });
    }

    // sender_id always comes from the verified JWT (never from req.body)
    const senderId = req.user.id;

    const [result] = await pool.execute(
      `INSERT INTO messages (sender_id, receiver_id, product_id, order_id, body)
       VALUES (?, ?, ?, ?, ?)`,
      [senderId, receiverId, productId, orderId, messageBody]
    );

    return res.status(201).json({
      id: result.insertId,
      sender_id: senderId,
      receiver_id: receiverId,
      product_id: productId,
      order_id: orderId,
      body: messageBody,
    });
  } catch (err) {
    console.error('Send message error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// GET /api/messages?conversationId=<otherUserId> (only participants can read)
router.get('/', verifyToken, async (req, res) => {
  const otherUserId = parsePositiveInt(req.query.conversationId);
  if (!otherUserId) {
    return res.status(400).json({ message: 'Valid conversationId query parameter is required.' });
  }

  try {
    // Always scoped to req.user.id, so a third user can never read someone else's chat
    const [rows] = await pool.execute(
      `SELECT id, sender_id, receiver_id, product_id, order_id, body, sent_at
       FROM messages
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       ORDER BY sent_at ASC, id ASC`,
      [req.user.id, otherUserId, otherUserId, req.user.id]
    );

    return res.status(200).json(rows);
  } catch (err) {
    console.error('Get messages error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
