const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'storage');
const DATA_PATH = path.join(DATA_DIR, 'alpalin-data.json');

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(DATA_PATH, JSON.stringify({ orders: [], activities: [] }, null, 2), 'utf8');
  }
}

function readData() {
  ensureDataFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    return { orders: [], activities: [] };
  }
}

function writeData(data) {
  ensureDataFile();
  const tmpPath = `${DATA_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DATA_PATH);
}

function logActivity(type, action, summary) {
  const data = readData();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: type || 'system',
    action: action || 'event',
    summary: summary || '',
    createdAt: new Date().toISOString(),
  };
  data.activities = [entry, ...data.activities].slice(0, 100);
  writeData(data);
  return entry;
}

function listActivities() {
  return readData().activities;
}

function clearActivities() {
  const data = readData();
  data.activities = [];
  writeData(data);
}

function listOrders() {
  return readData().orders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function getOrderStats(orders = listOrders()) {
  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const paidCount = orders.filter((o) => o.status === 'paid').length;
  const shippedCount = orders.filter((o) => o.status === 'shipped').length;
  const cancelledCount = orders.filter((o) => o.status === 'cancelled').length;

  return {
    totalOrders,
    totalRevenue: Number(totalRevenue.toFixed(2)),
    pendingCount,
    paidCount,
    shippedCount,
    cancelledCount,
  };
}

function addOrder(order) {
  const data = readData();
  data.orders.unshift(order);
  data.activities = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: 'order',
      action: 'created',
      summary: `Order ${order.orderNumber} for ${order.customerName} ($${Number(order.total).toFixed(2)})`,
      createdAt: new Date().toISOString(),
    },
    ...data.activities,
  ].slice(0, 100);
  writeData(data);
  return order;
}

function updateOrder(id, patch) {
  const data = readData();
  const idx = data.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;

  const updated = {
    ...data.orders[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  data.orders[idx] = updated;
  data.activities = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: 'order',
      action: 'updated',
      summary: `Order ${updated.orderNumber} marked ${updated.status}`,
      createdAt: new Date().toISOString(),
    },
    ...data.activities,
  ].slice(0, 100);
  writeData(data);
  return updated;
}

function deleteOrder(id) {
  const data = readData();
  const idx = data.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;

  const [removed] = data.orders.splice(idx, 1);
  data.activities = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: 'order',
      action: 'deleted',
      summary: `Deleted order ${removed.orderNumber}`,
      createdAt: new Date().toISOString(),
    },
    ...data.activities,
  ].slice(0, 100);
  writeData(data);
  return removed;
}

module.exports = {
  listOrders,
  getOrderStats,
  addOrder,
  updateOrder,
  deleteOrder,
  logActivity,
  listActivities,
  clearActivities,
};
