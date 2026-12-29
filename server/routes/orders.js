const express = require('express');
const pool = require('../db');
// server/middleware/auth.js exports verifyToken (equivalent to requireAuth) and requireRole
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
const ALLOWED_STATUSES = new Set(['Placed', 'Paid', 'Packed', 'In transit', 'Shipped', 'Delivered']);

function parseOrderId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// POST /api/orders/:id/pay (owner only)
router.post('/:id/pay', verifyToken, async (req, res) => {
  const orderId = parseOrderId(req.params.id);
  if (!orderId) {
    return res.status(400).json({ message: 'Invalid order id.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      'SELECT id, user_id, status FROM orders WHERE id = ? FOR UPDATE',
      [orderId]
    );

    // Return 404 for both missing orders and orders owned by someone else
    if (rows.length === 0 || Number(rows[0].user_id) !== Number(req.user.id)) {
      await conn.rollback();
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (rows[0].status !== 'Placed') {
      await conn.rollback();
      return res.status(400).json({ message: 'Order already paid' });
    }

    await conn.execute(
      "UPDATE orders SET status = 'Paid' WHERE id = ?",
      [orderId]
    );

    await conn.execute(
      "INSERT INTO order_status_events (order_id, status) VALUES (?, 'Paid')",
      [orderId]
    );

    await conn.commit();
    return res.status(200).json({ message: 'Order paid successfully.', orderId, status: 'Paid' });
  } catch (err) {
    await conn.rollback();
    console.error('Pay order error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  } finally {
    conn.release();
  }
});

// GET /api/orders (logged-in user's orders, newest first)
router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, total, status, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`,
      [req.user.id]
    );

    const orders = rows.map((row) => ({
      id: row.id,
      total: Number(row.total),
      status: row.status,
      created_at: row.created_at,
    }));

    return res.status(200).json(orders);
  } catch (err) {
    console.error('List orders error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// GET /api/orders/:id (owner only; returns 404 for another user's order)
router.get('/:id', verifyToken, async (req, res) => {
  const orderId = parseOrderId(req.params.id);
  if (!orderId) {
    return res.status(400).json({ message: 'Invalid order id.' });
  }

  try {
    const [orders] = await pool.execute(
      `SELECT id, total, status, shipping_name, shipping_address, city, postal_code, created_at
       FROM orders
       WHERE id = ? AND user_id = ?`,
      [orderId, req.user.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const [items] = await pool.execute(
      `SELECT p.name, oi.quantity, oi.unit_price
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`,
      [orderId]
    );

    const [events] = await pool.execute(
      `SELECT status, changed_at
       FROM order_status_events
       WHERE order_id = ?
       ORDER BY changed_at ASC, id ASC`,
      [orderId]
    );

    const order = orders[0];
    return res.status(200).json({
      id: order.id,
      total: Number(order.total),
      status: order.status,
      shipping_name: order.shipping_name,
      shipping_address: order.shipping_address,
      city: order.city,
      postal_code: order.postal_code,
      created_at: order.created_at,
      items: items.map((item) => ({
        name: item.name,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
      })),
      status_events: events,
    });
  } catch (err) {
    console.error('Get order detail error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// PUT /api/orders/:id/status (seller only, must sell at least one product in the order)
router.put('/:id/status', verifyToken, requireRole('seller'), async (req, res) => {
  const orderId = parseOrderId(req.params.id);
  if (!orderId) {
    return res.status(400).json({ message: 'Invalid order id.' });
  }

  const { status } = req.body || {};
  const nextStatus = status ? String(status).trim() : '';

  if (!ALLOWED_STATUSES.has(nextStatus)) {
    return res.status(400).json({
      message: 'Invalid status. Must be Placed, Paid, Packed, In transit, Shipped, or Delivered.',
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orderRows] = await conn.execute(
      'SELECT id FROM orders WHERE id = ?',
      [orderId]
    );
    if (orderRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Verify this seller owns at least one product in the order
    const [sellerCheck] = await conn.execute(
      `SELECT oi.id
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ? AND p.seller_id = ?
       LIMIT 1`,
      [orderId, req.user.id]
    );

    if (sellerCheck.length === 0) {
      await conn.rollback();
      return res.status(403).json({
        message: 'Forbidden. You do not sell any product in this order.',
      });
    }

    await conn.execute(
      'UPDATE orders SET status = ? WHERE id = ?',
      [nextStatus, orderId]
    );

    await conn.execute(
      'INSERT INTO order_status_events (order_id, status) VALUES (?, ?)',
      [orderId, nextStatus]
    );

    await conn.commit();
    return res.status(200).json({
      message: 'Order status updated.',
      orderId,
      status: nextStatus,
    });
  } catch (err) {
    await conn.rollback();
    console.error('Update order status error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
