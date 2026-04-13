const express = require("express");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json()); // Middleware to parse JSON bodies

// --- Configuration ---
// process.env.PORT is required for Render deployment
const PORT = process.env.PORT || 3000;
// In production (Render), set JWT_SECRET in the environment variables
const SECRET_KEY = process.env.JWT_SECRET || "development_secret_key_123";

// --- In-Memory Data Storage ---
let products = [
  { id: 1, name: "Laptop", price: 999.99, stock: 10 },
  { id: 2, name: "Mouse", price: 25.5, stock: 50 },
];
let nextId = 3;

// --- 1. Authentication Endpoint ---
// POST /login - Get a token
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  // For practice, we accept a hardcoded mock user
  if (username === "admin" && password === "password123") {
    const payload = { username: username, role: "admin" };
    // Token expires in 1 hour
    const token = jwt.sign(payload, SECRET_KEY, { expiresIn: "1h" });

    return res.json({ message: "Login successful", token: token });
  }

  return res
    .status(401)
    .json({ error: "Invalid credentials. Use admin / password123" });
});

// --- 2. Middleware ---
// Protects routes by requiring a valid JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  // Expected format: "Bearer <token>"
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token." });
    }
    req.user = user; // Attach user info to the request
    next(); // Proceed to the actual route
  });
}

// --- 3. CRUD Endpoints (Protected) ---

// GET /products - Fetch all
app.get("/products", authenticateToken, (req, res) => {
  res.json(products);
});

// GET /products/:id - Fetch one
app.get("/products/:id", authenticateToken, (req, res) => {
  const id = parseInt(req.params.id);
  const product = products.find((p) => p.id === id);

  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json(product);
});

// POST /products - Create
app.post("/products", authenticateToken, (req, res) => {
  const { name, price, stock } = req.body;

  if (!name || price == null) {
    return res.status(400).json({ error: "Name and price are required" });
  }

  const newProduct = { id: nextId++, name, price, stock: stock || 0 };
  products.push(newProduct);
  res.status(201).json(newProduct);
});

// PUT /products/:id - Replace completely
app.put("/products/:id", authenticateToken, (req, res) => {
  const id = parseInt(req.params.id);
  const index = products.findIndex((p) => p.id === id);

  if (index === -1) return res.status(404).json({ error: "Product not found" });

  // PUT replaces the whole object (keeping the original ID)
  const { name, price, stock } = req.body;
  products[index] = { id, name, price, stock: stock || 0 };
  res.json(products[index]);
});

// PATCH /products/:id - Partial update
app.patch("/products/:id", authenticateToken, (req, res) => {
  const id = parseInt(req.params.id);
  const product = products.find((p) => p.id === id);

  if (!product) return res.status(404).json({ error: "Product not found" });

  // Update only the fields provided in the request body
  if (req.body.name !== undefined) product.name = req.body.name;
  if (req.body.price !== undefined) product.price = req.body.price;
  if (req.body.stock !== undefined) product.stock = req.body.stock;

  res.json(product);
});

// DELETE /products/:id - Remove
app.delete("/products/:id", authenticateToken, (req, res) => {
  const id = parseInt(req.params.id);
  const index = products.findIndex((p) => p.id === id);

  if (index === -1) return res.status(404).json({ error: "Product not found" });

  const deletedProduct = products.splice(index, 1);
  res.json({
    message: "Product deleted successfully",
    deletedProduct: deletedProduct[0],
  });
});

// --- Start the Server ---
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Test locally at: http://localhost:${PORT}`);
});
