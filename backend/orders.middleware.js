// Small backend rules for /orders that plain json-server cannot do itself.
//
// 1. GET /orders?productId=1
//    json-server only filters top-level fields, so it cannot look inside
//    order.items. This middleware filters the orders by product for us.
//
// 2. POST /orders
//    Creates the order AND lowers every product's stock in one go.
//    If any item is invalid, nothing is changed. If all items are valid,
//    all changes are made in memory and written to db.json once.
//    Each item stores a snapshot (title, unitPrice) from the current product,
//    and the server always computes totalAmount itself.
//
// Loaded by json-server through the "start" script in package.json.

// Turn a value into a positive number id, or null if it is not valid.
function normalizeId(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

// Same ids may arrive as "1" or 1, so always compare after normalizing.
function isSameId(first, second) {
  return normalizeId(first) === normalizeId(second);
}

// Check the request body shape. Returns an error text, or null when valid.
function validateBody(body) {
  if (!body || typeof body !== "object") return "Order payload is missing.";
  if (!normalizeId(body.userId)) return "User is required.";
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return "Order must contain at least one product.";
  }

  const seenIds = [];
  for (const item of body.items) {
    if (!item || typeof item !== "object") return "Invalid order item.";

    const productId = normalizeId(item.productId);
    if (!productId) return "Each item needs a valid productId.";

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return "Quantity must be a whole number greater than 0.";
    }
    if (seenIds.includes(productId)) {
      return "Each product can appear only once in an order.";
    }
    seenIds.push(productId);
  }

  return null;
}

module.exports = function ordersMiddleware(req, res, next) {
  // json-server gives every request the database as req.app.db.
  const db = req.app.db;
  if (!db) return next();

  // GET /orders?productId=1 -> only orders that contain this product.
  if (
    req.method === "GET" &&
    req.path === "/orders" &&
    req.query.productId !== undefined
  ) {
    const productId = normalizeId(req.query.productId);
    const orders = db.get("orders").value() || [];

    const matching = orders.filter((order) =>
      (order.items || []).some((item) => isSameId(item.productId, productId)),
    );

    res.json(matching);
    return;
  }

  // POST /orders -> create one order with many products + lower stock.
  if (req.method === "POST" && req.path === "/orders") {
    const body = req.body;

    const shapeError = validateBody(body);
    if (shapeError) {
      res.status(400).json({ message: shapeError });
      return;
    }

    const products = db.get("products").value() || [];
    const updates = [];
    const items = [];
    let totalAmount = 0;

    // First check every item. Do not change anything yet.
    for (const item of body.items) {
      const productId = normalizeId(item.productId);
      const quantity = item.quantity;
      const product = products.find((p) => isSameId(p.id, productId));

      if (!product) {
        res.status(400).json({
          message: `Product ${productId} was not found.`,
        });
        return;
      }
      // Only approved, non-deleted products can be bought. Rejected/pending
      // products stay in the database so old orders can still show them.
      if (product.isDeleted || product.status !== "approved") {
        res.status(400).json({
          message: `${product.title} is not available right now.`,
        });
        return;
      }
      if (quantity > product.stock) {
        res.status(400).json({
          message: `Only ${product.stock} item(s) left in stock for ${product.title}.`,
        });
        return;
      }

      // Snapshot fields come from the current product; any client-supplied
      // title/unitPrice is ignored so old orders keep the price that was paid.
      items.push({
        productId,
        title: product.title,
        unitPrice: product.price,
        quantity,
      });
      updates.push({ product, quantity });
      // The server calculates the total itself; never trust the client's price.
      totalAmount += product.price * quantity;
    }

    // All checks passed. Apply every change, then write db.json once.
    for (const { product, quantity } of updates) {
      product.stock = product.stock - quantity;
    }

    const order = db
      .get("orders")
      .insert({
        userId: normalizeId(body.userId),
        items,
        totalAmount,
      })
      .value();

    db.write();

    res.status(201).json(order);
    return;
  }

  // Any other /orders request goes to json-server as usual.
  next();
};
