const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken, requireRole('admin'));

router.get('/stats', async (req, res) => {
  try {
    const [[users]] = await pool.execute('SELECT COUNT(*) AS count FROM users');
    const [[products]] = await pool.execute('SELECT COUNT(*) AS count FROM products');
    const [[orders]] = await pool.execute('SELECT COUNT(*) AS count FROM orders');
    const [[revenue]] = await pool.execute("SELECT COALESCE(SUM(total),0) AS total FROM orders WHERE status IN ('Paid','Packed','In transit','Shipped','Delivered')");
    const [[lowStock]] = await pool.execute('SELECT COUNT(*) AS count FROM products WHERE stock < 5');
    return res.json({
      users: Number(users.count),
      products: Number(products.count),
      orders: Number(orders.count),
      revenue: Number(revenue.total),
      low_stock: Number(lowStock.count),
    });
  } catch (err) {
    console.error('Admin stats error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC');
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.post('/users/admin', async (req, res) => {
  const name = req.body && req.body.name ? String(req.body.name).trim() : '';
  const email = req.body && req.body.email ? String(req.body.email).trim().toLowerCase() : '';
  const password = req.body && req.body.password ? String(req.body.password) : '';
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
  }
  try {
    const [existing] = await pool.execute('SELECT id FROM users WHERE email=?', [email]);
    if (existing.length) {
      return res.status(409).json({ message: 'Email is already registered.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      "INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')",
      [name, email, passwordHash]
    );
    return res.status(201).json({
      message: 'Admin account created.',
      user: { id: result.insertId, name, email, role: 'admin' },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email is already registered.' });
    }
    console.error('Create admin error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.put('/users/:id/role', async (req, res) => {
  const userId = Number(req.params.id);
  const role = req.body && req.body.role ? String(req.body.role).trim().toLowerCase() : '';
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ message: 'Invalid user id.' });
  }
  if (!['customer', 'seller', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role.' });
  }
  if (userId === Number(req.user.id)) {
    return res.status(400).json({ message: 'You cannot change your own role.' });
  }
  try {
    const [rows] = await pool.execute('SELECT id,role FROM users WHERE id=?', [userId]);
    if (!rows.length) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (rows[0].role === 'admin' && role !== 'admin') {
      const [[admins]] = await pool.execute(
        "SELECT COUNT(*) AS count FROM users WHERE role='admin'"
      );
      if (Number(admins.count) <= 1) {
        return res.status(400).json({ message: 'The last admin account cannot be demoted.' });
      }
    }
    await pool.execute('UPDATE users SET role=? WHERE id=?', [role, userId]);
    return res.json({ message: 'User role updated.', userId, role });
  } catch (err) {
    console.error('Update role error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/products', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT id,seller_id,name,price,stock,category FROM products ORDER BY id DESC');
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT o.id,o.user_id,u.name AS customer_name,o.total,o.status,o.created_at
       FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/analytics', async (req, res) => {
  try {
    const [[orders]] = await pool.execute('SELECT COUNT(*) AS count FROM orders');
    const [[revenue]] = await pool.execute(
      "SELECT COALESCE(SUM(total),0) AS total FROM orders WHERE status IN ('Paid','Packed','In transit','Shipped','Delivered')"
    );
    const [[sellers]] = await pool.execute(
      "SELECT COUNT(*) AS count FROM users WHERE role='seller'"
    );
    const [messageRows] = await pool.execute(
      `SELECT sender_id, receiver_id FROM messages
       WHERE sender_id IN (SELECT id FROM users WHERE role='customer')
          OR receiver_id IN (SELECT id FROM users WHERE role='customer')`
    );
    const pairs = new Set(messageRows.map((row) =>
      [Number(row.sender_id), Number(row.receiver_id)].sort((a, b) => a - b).join(':')
    ));
    return res.json({
      totalSales: Number(revenue.total),
      totalOrders: Number(orders.count),
      totalSellers: Number(sellers.count),
      openTickets: pairs.size,
    });
  } catch (err) {
    console.error('Admin analytics error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/sellers', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.id,u.name,u.email,COALESCE(u.seller_status,'Active') AS status,
              COUNT(DISTINCT p.id) AS product_count,
              COALESCE(SUM(oi.quantity*oi.unit_price),0) AS revenue
       FROM users u
       LEFT JOIN products p ON p.seller_id=u.id
       LEFT JOIN order_items oi ON oi.product_id=p.id
       WHERE u.role='seller'
       GROUP BY u.id,u.name,u.email,u.seller_status
       ORDER BY u.created_at DESC`
    );
    return res.json(rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      status: row.status,
      product_count: Number(row.product_count),
      revenue: Number(row.revenue),
    })));
  } catch (err) {
    console.error('Admin sellers error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.put('/sellers/:id/status', async (req, res) => {
  const sellerId = Number(req.params.id);
  const status = req.body && req.body.status ? String(req.body.status).trim() : '';
  if (!Number.isInteger(sellerId) || sellerId <= 0) {
    return res.status(400).json({ message: 'Invalid seller id.' });
  }
  if (!['Active', 'Pending', 'Suspended'].includes(status)) {
    return res.status(400).json({ message: 'Invalid seller status.' });
  }
  try {
    const [result] = await pool.execute(
      "UPDATE users SET seller_status=? WHERE id=? AND role='seller'",
      [status, sellerId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Seller not found.' });
    }
    return res.json({ message: 'Seller status updated.', sellerId, status });
  } catch (err) {
    console.error('Admin seller status error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/tickets', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT m.sender_id,m.receiver_id,m.body,m.sent_at,
              sender.name AS sender_name,receiver.name AS receiver_name,
              sender.role AS sender_role,receiver.role AS receiver_role
       FROM messages m
       JOIN users sender ON sender.id=m.sender_id
       JOIN users receiver ON receiver.id=m.receiver_id
       WHERE sender.role='customer' OR receiver.role='customer'
       ORDER BY m.sent_at DESC,m.id DESC`
    );
    const pairs = new Map();
    rows.forEach((row) => {
      const key = [Number(row.sender_id), Number(row.receiver_id)].sort((a, b) => a - b).join(':');
      if (pairs.has(key)) return;
      const party = row.sender_role === 'customer' || row.receiver_role === 'customer'
        ? 'Customer' : 'Seller';
      pairs.set(key, {
        id: key,
        subject: String(row.body || '').trim().slice(0, 60) || 'Support conversation',
        party,
        conversation_id: key,
        sender_id: row.sender_id,
        receiver_id: row.receiver_id,
        status: 'Open',
        last_at: row.sent_at,
      });
    });
    return res.json([...pairs.values()]);
  } catch (err) {
    console.error('Admin tickets error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
