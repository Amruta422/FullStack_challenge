import express from "express";
import bcrypt from "bcryptjs";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { addFilter, buildSort, sortMaps } from "../utils/sql.js";
import { hasErrors, validateStorePayload, validateUserPayload } from "../utils/validators.js";

export const adminRouter = express.Router();

adminRouter.use(requireAuth, requireRole("ADMIN"));

adminRouter.get("/dashboard", async (_req, res, next) => {
  try {
    const [users, stores, ratings] = await Promise.all([
      query("SELECT count(*)::int AS total FROM users"),
      query("SELECT count(*)::int AS total FROM stores"),
      query("SELECT count(*)::int AS total FROM ratings")
    ]);

    res.json({
      totalUsers: users.rows[0].total,
      totalStores: stores.rows[0].total,
      totalRatings: ratings.rows[0].total
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/users", async (req, res, next) => {
  try {
    const errors = validateUserPayload(req.body, { allowRole: true });
    if (hasErrors(errors)) return res.status(400).json({ errors });

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, address, role`,
      [req.body.name.trim(), req.body.email.toLowerCase(), passwordHash, req.body.address.trim(), req.body.role]
    );
    res.status(201).json({ user: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Email already exists." });
    next(error);
  }
});

adminRouter.get("/users", async (req, res, next) => {
  try {
    const params = [];
    const filters = [];
    addFilter(filters, params, "u.name", req.query.name);
    addFilter(filters, params, "u.email", req.query.email);
    addFilter(filters, params, "u.address", req.query.address);
    addFilter(filters, params, "u.role::text", req.query.role);
    const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
    const orderBy = buildSort(req.query.sortBy, req.query.sortDir, sortMaps.users);

    const result = await query(
      `SELECT u.id, u.name, u.email, u.address, u.role,
        CASE WHEN u.role = 'OWNER' THEN round(avg(r.score)::numeric, 2) ELSE NULL END AS rating
       FROM users u
       LEFT JOIN stores s ON s.owner_id = u.id
       LEFT JOIN ratings r ON r.store_id = s.id
       ${where}
       GROUP BY u.id
       ORDER BY ${orderBy}`,
      params
    );
    res.json({ users: result.rows });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/users/:id", async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.id, u.name, u.email, u.address, u.role,
        CASE WHEN u.role = 'OWNER' THEN round(avg(r.score)::numeric, 2) ELSE NULL END AS rating
       FROM users u
       LEFT JOIN stores s ON s.owner_id = u.id
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE u.id = $1
       GROUP BY u.id`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ message: "User not found." });
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/stores", async (req, res, next) => {
  try {
    const errors = validateStorePayload(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });

    const result = await query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id`,
      [req.body.name.trim(), req.body.email.toLowerCase(), req.body.address.trim(), req.body.ownerId || null]
    );
    res.status(201).json({ store: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Store email already exists." });
    next(error);
  }
});

adminRouter.get("/stores", async (req, res, next) => {
  try {
    const params = [];
    const filters = [];
    addFilter(filters, params, "s.name", req.query.name);
    addFilter(filters, params, "s.email", req.query.email);
    addFilter(filters, params, "s.address", req.query.address);
    const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
    const orderBy = buildSort(req.query.sortBy, req.query.sortDir, sortMaps.stores);

    const result = await query(
      `SELECT s.id, s.name, s.email, s.address, round(avg(r.score)::numeric, 2) AS rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       ${where}
       GROUP BY s.id
       ORDER BY ${orderBy}`,
      params
    );
    res.json({ stores: result.rows });
  } catch (error) {
    next(error);
  }
});
