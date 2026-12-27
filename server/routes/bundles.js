const express = require('express');
const pool = require('../db');
// server/middleware/auth.js exports verifyToken (equivalent to requireAuth) and requireRole
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// POST /api/bundles (seller only)
router.post('/', verifyToken, requireRole('seller'), async (req, res) => {
  const { name, bundle_price, product_ids } = req.body || {};

  const bundleName = name ? String(name).trim() : '';
  if (!bundleName) {
    return res.status(400).json({ message: 'Bundle name is required.' });
  }

  const bundlePrice = Number(bundle_price);
  if (Number.isNaN(bundlePrice) || bundlePrice <= 0) {
    return res.status(400).json({ message: 'bundle_price must be a number greater than 0.' });
  }

  if (!Array.isArray(product_ids) || product_ids.length < 2) {
    return res.status(400).json({ message: 'product_ids must be an array with at least 2 products.' });
  }

  const uniqueIds = [];
  const seen = new Set();
  for (const rawId of product_ids) {
    const id = parsePositiveInt(rawId);
    if (!id) {
      return res.status(400).json({ message: 'All product_ids must be valid positive integers.' });
    }
    if (!seen.has(id)) {
      seen.add(id);
      uniqueIds.push(id);
    }
  }

  if (uniqueIds.length < 2) {
    return res.status(400).json({ message: 'A bundle must include at least 2 distinct products.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Build placeholders purely from array length (user values stay in params)
    const placeholders = uniqueIds.map(() => '?').join(', ');
    const [products] = await conn.execute(
      `SELECT id, seller_id, name, price FROM products WHERE id IN (${placeholders})`,
      uniqueIds
    );

    if (products.length !== uniqueIds.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'One or more products were not found.' });
    }

    // All products in the bundle must belong to the logged-in seller
    const foreignProduct = products.find(
      (p) => Number(p.seller_id) !== Number(req.user.id)
    );
    if (foreignProduct) {
      await conn.rollback();
      return res.status(403).json({
        message: 'Forbidden. All products in a bundle must belong to you.',
      });
    }

    // Always calculate the sum from database prices
    const sumPrice = Number(
      products.reduce((acc, p) => acc + Number(p.price), 0).toFixed(2)
    );
    const savings = Number((sumPrice - bundlePrice).toFixed(2));

    if (bundlePrice >= sumPrice) {
      await conn.rollback();
      return res.status(400).json({
        message: `bundle_price must be less than the product sum (${sumPrice}). Current savings: ${savings}.`,
      });
    }

    const [bundleResult] = await conn.execute(
      'INSERT INTO bundles (seller_id, name, bundle_price) VALUES (?, ?, ?)',
      [req.user.id, bundleName, Number(bundlePrice.toFixed(2))]
    );
    const bundleId = bundleResult.insertId;

    for (const productId of uniqueIds) {
      await conn.execute(
        'INSERT INTO bundle_items (bundle_id, product_id) VALUES (?, ?)',
        [bundleId, productId]
      );
    }

    await conn.commit();
    return res.status(201).json({
      id: bundleId,
      seller_id: req.user.id,
      name: bundleName,
      bundle_price: Number(bundlePrice.toFixed(2)),
      total_price: sumPrice,
      savings,
      product_ids: uniqueIds,
    });
  } catch (err) {
    await conn.rollback();
    console.error('Create bundle error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  } finally {
    conn.release();
  }
});

// GET /api/products/:id/frequently-bought (public)
router.get('/:id/frequently-bought', async (req, res) => {
  const productId = parsePositiveInt(req.params.id);
  if (!productId) {
    return res.status(400).json({ message: 'Invalid product id.' });
  }

  try {
    // Use pool.query with literal LIMIT 3 (not a ? placeholder)
    const [pairs] = await pool.query(
      `SELECT oi2.product_id, COUNT(*) AS times_together
       FROM order_items oi1
       JOIN order_items oi2 ON oi1.order_id = oi2.order_id
       WHERE oi1.product_id = ? AND oi2.product_id <> oi1.product_id
       GROUP BY oi2.product_id
       ORDER BY times_together DESC
       LIMIT 3`,
      [productId]
    );

    if (pairs.length === 0) {
      return res.status(200).json([]);
    }

    const ids = pairs.map((row) => Number(row.product_id));
    const countMap = new Map(
      pairs.map((row) => [Number(row.product_id), Number(row.times_together)])
    );

    const placeholders = ids.map(() => '?').join(', ');
    const [products] = await pool.execute(
      `SELECT id, seller_id, name, price, category, stock, image_url
       FROM products
       WHERE id IN (${placeholders})`,
      ids
    );

    // Keep most-frequently-bought ordering
    const productMap = new Map(products.map((p) => [Number(p.id), p]));
    const result = ids
      .filter((id) => productMap.has(id))
      .map((id) => {
        const p = productMap.get(id);
        return {
          id: p.id,
          seller_id: p.seller_id,
          name: p.name,
          price: Number(p.price),
          category: p.category,
          stock: Number(p.stock),
          image_url: p.image_url,
          times_together: countMap.get(id) || 0,
        };
      });

    return res.status(200).json(result);
  } catch (err) {
    console.error('Frequently bought error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
