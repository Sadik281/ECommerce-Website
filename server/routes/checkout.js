const express = require('express');
const pool = require('../db');
// server/middleware/auth.js exports verifyToken (equivalent to requireAuth) and requireRole
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Helper to throw HTTP-aware errors inside a transaction
function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// POST /api/checkout (customer only)
router.post('/checkout', verifyToken, requireRole('customer'), async (req, res) => {
  const { name, address, city, postal_code } = req.body || {};

  const shippingName = name ? String(name).trim() : '';
  const shippingAddress = address ? String(address).trim() : '';
  const shippingCity = city ? String(city).trim() : '';
  const postalCode = postal_code ? String(postal_code).trim() : '';

  if (!shippingName || !shippingAddress || !shippingCity || !postalCode) {
    return res.status(400).json({
      message: 'name, address, city, and postal_code are required.',
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Read user's cart items joined with products
    const [cartItems] = await conn.execute(
      `SELECT c.product_id, c.quantity, p.name
       FROM cart_items c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = ?`,
      [req.user.id]
    );

    if (cartItems.length === 0) {
      throw httpError(400, 'Cart is empty');
    }

    // 2. Lock each product row in consistent order (prevents deadlocks and overselling)
    const sortedItems = [...cartItems].sort(
      (a, b) => Number(a.product_id) - Number(b.product_id)
    );

    let total = 0;
    const lockedItems = [];

    for (const item of sortedItems) {
      const productId = Number(item.product_id);
      const qty = Number(item.quantity);
      if (Number.isNaN(productId) || Number.isNaN(qty) || qty <= 0 || qty > 999) {
        throw httpError(400, 'Invalid cart item quantity');
      }

      const [products] = await conn.execute(
        'SELECT name, stock, price FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      if (products.length === 0) {
        throw httpError(400, `Product not found for id ${productId}`);
      }

      const product = products[0];
      if (Number(product.stock) < qty) {
        throw httpError(400, `Not enough stock for ${product.name}`);
      }

      const unitPrice = Number(product.price);
      total += unitPrice * qty;

      lockedItems.push({
        productId,
        quantity: qty,
        unitPrice,
      });
    }

    const orderTotal = Number(total.toFixed(2));

    // 3. Insert order with status 'Placed'
    const [orderResult] = await conn.execute(
      `INSERT INTO orders (user_id, total, status, shipping_name, shipping_address, city, postal_code)
       VALUES (?, ?, 'Placed', ?, ?, ?, ?)`,
      [req.user.id, orderTotal, shippingName, shippingAddress, shippingCity, postalCode]
    );
    const orderId = orderResult.insertId;

    // 4. Insert order_items with locked unit_price and decrement stock
    for (const item of lockedItems) {
      await conn.execute(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [orderId, item.productId, item.quantity, item.unitPrice]
      );

      await conn.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.productId]
      );
    }

    // 5. Record initial status event
    await conn.execute(
      `INSERT INTO order_status_events (order_id, status)
       VALUES (?, 'Placed')`,
      [orderId]
    );

    // 6. Clear the user's cart
    await conn.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);

    await conn.commit();
    return res.status(201).json({ orderId });
  } catch (err) {
    await conn.rollback();
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    console.error('Checkout error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
