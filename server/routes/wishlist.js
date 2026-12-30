const express = require('express');
const pool = require('../db');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

function parseProductId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT p.id,p.name,p.category,p.price,p.image_url
       FROM wishlist_items w JOIN products p ON p.id=w.product_id
       WHERE w.user_id=? ORDER BY w.created_at DESC,w.id DESC`,
      [req.user.id]
    );
    return res.json(rows.map((row) => ({ ...row, price: Number(row.price) })));
  } catch (err) {
    console.error('Wishlist list error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.post('/', async (req, res) => {
  const productId = parseProductId(req.body && req.body.productId);
  if (!productId) return res.status(400).json({ message: 'Valid productId is required.' });
  try {
    const [products] = await pool.execute('SELECT id FROM products WHERE id=?', [productId]);
    if (!products.length) return res.status(404).json({ message: 'Product not found.' });
    await pool.execute(
      'INSERT IGNORE INTO wishlist_items(user_id,product_id) VALUES(?,?)',
      [req.user.id, productId]
    );
    return res.status(201).json({ message: 'Saved to wishlist.', productId });
  } catch (err) {
    console.error('Wishlist add error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

router.delete('/:productId', async (req, res) => {
  const productId = parseProductId(req.params.productId);
  if (!productId) return res.status(400).json({ message: 'Invalid product id.' });
  try {
    await pool.execute(
      'DELETE FROM wishlist_items WHERE user_id=? AND product_id=?',
      [req.user.id, productId]
    );
    return res.json({ message: 'Removed from wishlist.', productId });
  } catch (err) {
    console.error('Wishlist remove error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
