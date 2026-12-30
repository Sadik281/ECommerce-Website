const express = require('express');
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

module.exports = router;
