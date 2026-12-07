const express = require('express');
const crypto = require('crypto');
const store = require('../utils/localDataStore');

const router = express.Router();

const VALID_STATUSES = ['pending', 'paid', 'shipped', 'cancelled'];

// GET /api/orders — list local orders + summary stats
router.get('/', (req, res) => {
  try {
    const { status = '', search = '' } = req.query;
    let orders = store.listOrders();
    const stats = store.getOrderStats(orders);

    if (status && status !== 'all') {
      orders = orders.filter((o) => o.status === String(status).toLowerCase());
    }
    if (search) {
      const q = String(search).toLowerCase();
      orders = orders.filter(
        (o) =>
          (o.orderNumber && o.orderNumber.toLowerCase().includes(q)) ||
          (o.customerName && o.customerName.toLowerCase().includes(q)) ||
          (o.customerEmail && o.customerEmail.toLowerCase().includes(q))
      );
    }

    res.json({ orders, stats });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to list orders.' });
  }
});

// GET /api/orders/activity — recent workspace activity feed
router.get('/activity', (req, res) => {
  try {
    res.json({ activities: store.listActivities() });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to fetch activity feed.' });
  }
});

// POST /api/orders/activity/clear — clear activity feed
router.post('/activity/clear', (req, res) => {
  try {
    store.clearActivities();
    res.json({ message: 'Activity feed cleared.' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to clear activity feed.' });
  }
});

// POST /api/orders — create a new order
router.post('/', (req, res) => {
  try {
    const { customerName, customerEmail = '', items = [], notes = '', status = 'pending' } = req.body || {};
    if (!customerName || !String(customerName).trim()) {
      return res.status(400).json({ message: 'Customer name is required.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'At least one line item is required.' });
    }

    const normalizedItems = items.map((item) => {
      const qty = Math.max(1, Number(item.qty) || 1);
      const price = Math.max(0, Number(item.price) || 0);
      return {
        productId: item.productId || null,
        name: String(item.name || 'Item').trim(),
        price: Number(price.toFixed(2)),
        qty,
        subtotal: Number((qty * price).toFixed(2)),
      };
    });

    const total = Number(
      normalizedItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)
    );
    const safeStatus = VALID_STATUSES.includes(String(status).toLowerCase())
      ? String(status).toLowerCase()
      : 'pending';

    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const order = {
      id: crypto.randomUUID(),
      orderNumber,
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim(),
      status: safeStatus,
      items: normalizedItems,
      total,
      notes: String(notes).trim(),
      createdAt: new Date().toISOString(),
    };

    store.addOrder(order);
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to create order.' });
  }
});

// PATCH /api/orders/:id — update order status or notes
router.patch('/:id', (req, res) => {
  try {
    const { status, notes } = req.body || {};
    const patch = {};
    if (status !== undefined) {
      const normalized = String(status).toLowerCase();
      if (!VALID_STATUSES.includes(normalized)) {
        return res.status(400).json({ message: 'Invalid order status.' });
      }
      patch.status = normalized;
    }
    if (notes !== undefined) {
      patch.notes = String(notes).trim();
    }

    const updated = store.updateOrder(req.params.id, patch);
    if (!updated) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to update order.' });
  }
});

// DELETE /api/orders/:id — delete an order
router.delete('/:id', (req, res) => {
  try {
    const removed = store.deleteOrder(req.params.id);
    if (!removed) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    res.json({ message: 'Order deleted.', id: removed.id });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to delete order.' });
  }
});

module.exports = router;
