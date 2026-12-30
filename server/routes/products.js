const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

// Helper: convert MySQL DECIMAL price string to JS number
function formatProduct(row) {
  return {
    ...row,
    price: Number(row.price),
  };
}

function validateProduct(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Product data must be an object' };
  }

  const fields = {};
  const requiredFields = ['name', 'price', 'category', 'stock'];

  for (const field of requiredFields) {
    if (!partial && body[field] === undefined) {
      return { error: `${field} is required` };
    }
  }

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      return { error: 'Name must be a non-empty string' };
    }
    fields.name = body.name.trim();
  }

  if (body.description !== undefined) {
    if (body.description !== null && typeof body.description !== 'string') {
      return { error: 'Description must be a string or null' };
    }
    fields.description = body.description;
  }

  if (body.price !== undefined) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price <= 0) {
      return { error: 'Price must be a positive number' };
    }
    fields.price = body.price;
  }

  if (body.category !== undefined) {
    if (typeof body.category !== 'string' || !body.category.trim()) {
      return { error: 'Category must be a non-empty string' };
    }
    fields.category = body.category.trim();
  }

  if (body.stock !== undefined) {
    if (typeof body.stock !== 'number' || !Number.isInteger(body.stock) || body.stock < 0) {
      return { error: 'Stock must be a non-negative integer' };
    }
    fields.stock = body.stock;
  }

  if (body.image_url !== undefined) {
    if (body.image_url !== null && typeof body.image_url !== 'string') {
      return { error: 'Image URL must be a string or null' };
    }
    fields.image_url = body.image_url;
  }
  if (body.model_url !== undefined) {
    if (body.model_url !== null && typeof body.model_url !== 'string') {
      return { error: 'model_url must be a string or null' };
    }
    fields.model_url = body.model_url;
  }

  if (partial && Object.keys(fields).length === 0) {
    return { error: 'At least one product field is required' };
  }

  return { fields };
}

function parseProductId(value) {
  const productId = Number(value);
  return Number.isInteger(productId) && productId > 0 ? productId : null;
}

// 1. GET /api/products (Public, or seller-scoped with ?mine=true)
// Supports: ?search=...&category=...&minPrice=...&maxPrice=...&page=1
router.get('/', (req, res, next) => {
  if (req.query.mine === 'true') {
    return verifyToken(req, res, next);
  }
  next();
}, async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice, page = '1', sort = 'top-rated' } = req.query;

    // Validate page is a positive integer
    const pageNum = Number(page);
    if (isNaN(pageNum) || !Number.isInteger(pageNum) || pageNum < 1) {
      return res.status(400).json({ message: 'Invalid page number' });
    }

    const limit = 12;
    const offset = (pageNum - 1) * limit;

    // Build SQL step by step
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (req.query.mine === 'true') {
      sql += ' AND seller_id = ?';
      params.push(req.user.id);
    }

    if (search && search.trim() !== '') {
      sql += ' AND LOWER(name) LIKE LOWER(?)';
      params.push(`%${search.trim()}%`);
    }

    if (category && category.trim() !== '') {
      sql += ' AND category = ?';
      params.push(category.trim());
    }

    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      if (isNaN(min) || min < 0) {
        return res.status(400).json({ message: 'Invalid minPrice' });
      }
      sql += ' AND price >= ?';
      params.push(min);
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      if (isNaN(max) || max < 0) {
        return res.status(400).json({ message: 'Invalid maxPrice' });
      }
      sql += ' AND price <= ?';
      params.push(max);
    }

    const sortMap = {
      'price-asc': 'ORDER BY price ASC,id ASC',
      'price-desc': 'ORDER BY price DESC,id DESC',
      newest: 'ORDER BY id DESC',
      'top-rated': 'ORDER BY id DESC',
    };
    sql += ` ${sortMap[sort] || sortMap['top-rated']} LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const [rows] = await pool.query(sql, params);
    res.status(200).json(rows.map(formatProduct));
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/count', (req, res, next) => {
  if (req.query.mine === 'true') return verifyToken(req, res, next);
  next();
}, async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice } = req.query;
    let sql = 'SELECT COUNT(*) AS total FROM products WHERE 1=1';
    const params = [];
    if (req.query.mine === 'true') {
      sql += ' AND seller_id=?';
      params.push(req.user.id);
    }
    if (search && search.trim()) {
      sql += ' AND LOWER(name) LIKE LOWER(?)';
      params.push(`%${search.trim()}%`);
    }
    if (category && category.trim()) {
      sql += ' AND category=?';
      params.push(category.trim());
    }
    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      if (!Number.isFinite(min) || min < 0) return res.status(400).json({ message: 'Invalid minPrice' });
      sql += ' AND price>=?';
      params.push(min);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      if (!Number.isFinite(max) || max < 0) return res.status(400).json({ message: 'Invalid maxPrice' });
      sql += ' AND price<=?';
      params.push(max);
    }
    const [[row]] = await pool.execute(sql, params);
    return res.json({ total: Number(row.total) });
  } catch (err) {
    console.error('Product count error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/products/:id/frequently-bought (public)
router.get('/:id/frequently-bought', async (req, res) => {
  const productId = Number(req.params.id);
  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({ message: 'Invalid product id.' });
  }

  try {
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
      `SELECT id, seller_id, name, price, category, stock, image_url, model_url
       FROM products
       WHERE id IN (${placeholders})`,
      ids
    );
    const productMap = new Map(products.map((product) => [Number(product.id), product]));

    return res.status(200).json(ids
      .filter((id) => productMap.has(id))
      .map((id) => {
        const product = productMap.get(id);
        return {
          id: product.id,
          seller_id: product.seller_id,
          name: product.name,
          price: Number(product.price),
          category: product.category,
          stock: Number(product.stock),
          image_url: product.image_url,
          model_url: product.model_url,
          times_together: countMap.get(id) || 0,
        };
      }));
  } catch (err) {
    console.error('Frequently bought error:', err.message);
    return res.status(500).json({ message: 'Internal server error.' });
  }
});

// 2. GET /api/products/:id (Public)
router.get('/:id', async (req, res) => {
  try {
    const productId = Number(req.params.id);
    if (isNaN(productId) || !Number.isInteger(productId) || productId < 1) {
      return res.status(400).json({ message: 'Invalid product id' });
    }

    const [rows] = await pool.execute('SELECT * FROM products WHERE id = ?', [productId]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.status(200).json(formatProduct(rows[0]));
  } catch (err) {
    console.error('Error fetching product:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/products (Seller)
router.post('/', verifyToken, requireRole('seller'), async (req, res) => {
  const { fields, error } = validateProduct(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO products (seller_id, name, description, price, category, stock, image_url, model_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        req.user.id,
        fields.name,
        fields.description === undefined ? null : fields.description,
        fields.price,
        fields.category,
        fields.stock,
        fields.image_url === undefined ? null : fields.image_url,
        fields.model_url === undefined ? null : fields.model_url,
      ]
    );

    const [rows] = await pool.execute('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json(formatProduct(rows[0]));
  } catch (err) {
    console.error('Error creating product:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/products/:id (Seller)
router.put('/:id', verifyToken, requireRole('seller'), async (req, res) => {
  const productId = parseProductId(req.params.id);
  if (!productId) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  const { fields, error } = validateProduct(req.body, true);
  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT seller_id FROM products WHERE id = ?',
      [productId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (rows[0].seller_id !== req.user.id) {
      return res.status(403).json({ message: 'You do not own this product' });
    }

    const updates = Object.keys(fields);
    const assignments = updates.map((field) => `${field} = ?`).join(', ');
    await pool.execute(
      `UPDATE products SET ${assignments} WHERE id = ?`,
      [...updates.map((field) => fields[field]), productId]
    );

    const [updatedRows] = await pool.execute('SELECT * FROM products WHERE id = ?', [productId]);
    res.status(200).json(formatProduct(updatedRows[0]));
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/products/:id (Seller)
router.delete('/:id', verifyToken, requireRole('seller'), async (req, res) => {
  const productId = parseProductId(req.params.id);
  if (!productId) {
    return res.status(400).json({ message: 'Invalid product id' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      'SELECT seller_id FROM products WHERE id = ? FOR UPDATE',
      [productId]
    );
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Product not found' });
    }
    if (rows[0].seller_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({ message: 'You do not own this product' });
    }

    await connection.execute('DELETE FROM cart_items WHERE product_id = ?', [productId]);
    await connection.execute('DELETE FROM products WHERE id = ?', [productId]);
    await connection.commit();
    res.status(200).json({ message: 'Product deleted successfully' });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Error rolling back product deletion:', rollbackErr);
      }
    }
    console.error('Error deleting product:', err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

module.exports = router;