const express = require('express');
const pool = require('../db');
// server/middleware/auth.js exports verifyToken (equivalent to requireAuth)
const { verifyToken, requireRole } = require('../middleware/auth');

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
    if (receiverId === Number(req.user.id)) {
      return res.status(400).json({ message: 'Cannot send a message to yourself.' });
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

// GET /api/messages/conversations (logged-in user's conversation list)
router.get('/conversations', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT m.id, m.sender_id, m.receiver_id, m.body, m.sent_at,
              sender.name AS sender_name, receiver.name AS receiver_name
       FROM messages m
       JOIN users sender ON sender.id = m.sender_id
       JOIN users receiver ON receiver.id = m.receiver_id
       WHERE m.sender_id = ? OR m.receiver_id = ?
       ORDER BY m.sent_at DESC, m.id DESC`,
      [req.user.id, req.user.id]
    );
    const people = new Map();
    rows.forEach((row) => {
      const senderId = Number(row.sender_id);
      const receiverId = Number(row.receiver_id);
      const personId = senderId === Number(req.user.id) ? receiverId : senderId;
      if (!people.has(personId)) {
        people.set(personId, {
          user_id: personId,
          name: personId === senderId ? row.sender_name : row.receiver_name,
          last_message: row.body,
          last_at: row.sent_at,
        });
      }
    });
    return res.status(200).json([...people.values()]);
  } catch (err) {
    console.error('Conversation list error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// GET /api/messages/support/conversations (admin support inbox)
router.get('/support/conversations', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT m.id, m.sender_id, m.receiver_id, m.body, m.sent_at,
              sender.name AS sender_name, receiver.name AS receiver_name,
              sender.role AS sender_role, receiver.role AS receiver_role
       FROM messages m
       JOIN users sender ON sender.id = m.sender_id
       JOIN users receiver ON receiver.id = m.receiver_id
       ORDER BY m.sent_at DESC, m.id DESC`
    );
    const people = new Map();
    rows.forEach((row) => {
      const key = [Number(row.sender_id), Number(row.receiver_id)].sort((a, b) => a - b).join(':');
      if (!people.has(key)) {
        people.set(key, {
          conversation_key: key,
          sender_id: row.sender_id,
          receiver_id: row.receiver_id,
          sender_name: row.sender_name,
          receiver_name: row.receiver_name,
          sender_role: row.sender_role,
          receiver_role: row.receiver_role,
          last_message: row.body,
          last_at: row.sent_at,
        });
      }
    });
    return res.status(200).json([...people.values()]);
  } catch (err) {
    console.error('Support conversation list error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// GET /api/messages/support/conversation?sender_id=X&receiver_id=Y (admin only)
router.get('/support/conversation', verifyToken, requireRole('admin'), async (req, res) => {
  const senderId = parsePositiveInt(req.query.sender_id);
  const receiverId = parsePositiveInt(req.query.receiver_id);
  if (!senderId || !receiverId) {
    return res.status(400).json({ message: 'Valid sender_id and receiver_id are required.' });
  }
  try {
    const [rows] = await pool.execute(
      `SELECT id,sender_id,receiver_id,body,sent_at
       FROM messages
       WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)
       ORDER BY sent_at ASC,id ASC`,
      [senderId, receiverId, receiverId, senderId]
    );
    return res.status(200).json(rows);
  } catch (err) {
    console.error('Support conversation error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// POST /api/messages/support/reply (admin replies to a customer)
router.post('/support/reply', verifyToken, requireRole('admin'), async (req, res) => {
  const receiverId = parsePositiveInt(req.body && req.body.receiver_id);
  const body = req.body && req.body.body ? String(req.body.body).trim() : '';
  if (!receiverId) {
    return res.status(400).json({ message: 'Valid receiver_id is required.' });
  }
  if (!body) {
    return res.status(400).json({ message: 'Message body is required.' });
  }
  try {
    const [users] = await pool.execute('SELECT id FROM users WHERE id=?', [receiverId]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'Receiver not found.' });
    }
    const [result] = await pool.execute(
      'INSERT INTO messages(sender_id,receiver_id,body) VALUES(?,?,?)',
      [req.user.id, receiverId, body]
    );
    return res.status(201).json({ id: result.insertId, sender_id: req.user.id, receiver_id: receiverId, body });
  } catch (err) {
    console.error('Support reply error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// GET /api/messages?conversationId=<otherUserId> (only participants can read)
router.get('/', verifyToken, async (req, res) => {
  try {
    const rawConversationId = req.query.conversationId;
    const isConversationList = rawConversationId === undefined
      || rawConversationId === null
      || String(rawConversationId).trim() === '';

    if (isConversationList) {
      const [rows] = await pool.execute(
        `SELECT u.id AS partner_id,
                u.name AS partner_name,
                u.role AS partner_role,
                m.body AS last_message,
                m.sent_at AS last_sent_at
         FROM users u
         JOIN messages m ON m.id = (
           SELECT lm.id
           FROM messages lm
           WHERE (lm.sender_id = ? AND lm.receiver_id = u.id)
              OR (lm.sender_id = u.id AND lm.receiver_id = ?)
           ORDER BY lm.sent_at DESC, lm.id DESC
           LIMIT 1
         )
         WHERE u.id <> ?
           AND EXISTS (
             SELECT 1
             FROM messages involved
             WHERE (involved.sender_id = ? AND involved.receiver_id = u.id)
                OR (involved.sender_id = u.id AND involved.receiver_id = ?)
           )
         ORDER BY m.sent_at DESC, m.id DESC`,
        [req.user.id, req.user.id, req.user.id, req.user.id, req.user.id]
      );
      return res.status(200).json(rows);
    }

    const otherUserId = parsePositiveInt(rawConversationId);
    if (!otherUserId) {
      return res.status(400).json({ message: 'Valid conversationId query parameter is required.' });
    }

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
