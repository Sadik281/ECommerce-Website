const express = require('express');
const router = express.Router();
const MAX_QUANTITY = 999;
const pool = require('../db');
const { verifyToken } = require('../middleware/auth');

function parseProductId(value) {
  const productId = Number(value);
  return Number.isInteger(productId) && productId > 0 ? productId : null;
}

function isPositiveInteger(value) {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

router.use(verifyToken);

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT ci.product_id AS productId, ci.quantity, p.name, p.description,
              p.price, p.category, p.stock, p.image_url
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ?`,
      [req.user.id]
    );

    const items = rows.map((row) => ({ ...row, price: Number(row.price) }));
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    res.status(200).json({ items, total });
  } catch (err) {
    console.error('Error fetching cart:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', async (req, res) => {
  const { productId, quantity } = req.body || {};
  const parsedProductId = parseProductId(productId);
  if (!parsedProductId || !isPositiveInteger(quantity) || quantity > MAX_QUANTITY) {
    return res.status(400).json({ message: 'Product ID and positive integer quantity are required' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [products] = await connection.execute(
      'SELECT stock FROM products WHERE id = ? FOR UPDATE',
      [parsedProductId]
    );
    if (products.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Product not found' });
    }

    const [cartItems] = await connection.execute(
      'SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, parsedProductId]
    );
    const currentQuantity = cartItems.length > 0 ? cartItems[0].quantity : 0;
    if (currentQuantity + quantity > products[0].stock) {
      await connection.rollback();
      return res.status(400).json({ message: 'Insufficient product stock' });
    }

    await connection.execute(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [req.user.id, parsedProductId, quantity]
    );
    await connection.commit();

    res.status(200).json({ message: 'Cart updated successfully' });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Error rolling back cart add:', rollbackErr);
      }
    }
    console.error('Error adding cart item:', err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

router.put('/:productId', async (req, res) => {
  const productId = parseProductId(req.params.productId);
  const { quantity } = req.body || {};
  if (!productId || !isPositiveInteger(quantity) || quantity > MAX_QUANTITY) {
    return res.status(400).json({ message: 'Product ID and positive integer quantity are required' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [products] = await connection.execute(
      'SELECT stock FROM products WHERE id = ? FOR UPDATE',
      [productId]
    );
    if (products.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Product not found' });
    }

    const [cartItems] = await connection.execute(
      'SELECT id FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );
    if (cartItems.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Cart item not found' });
    }
    if (quantity > products[0].stock) {
      await connection.rollback();
      return res.status(400).json({ message: 'Insufficient product stock' });
    }

    await connection.execute(
      'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
      [quantity, req.user.id, productId]
    );
    await connection.commit();

    res.status(200).json({ message: 'Cart item updated successfully' });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Error rolling back cart update:', rollbackErr);
      }
    }
    console.error('Error updating cart item:', err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

router.delete('/:productId', async (req, res) => {
  const productId = parseProductId(req.params.productId);
  if (!productId) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  try {
    const [result] = await pool.execute(
      'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cart item not found' });
    }
    res.status(200).json({ message: 'Cart item removed successfully' });
  } catch (err) {
    console.error('Error removing cart item:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
