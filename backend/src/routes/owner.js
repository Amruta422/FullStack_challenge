import express from "express";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { buildSort, sortMaps } from "../utils/sql.js";

export const ownerRouter = express.Router();

ownerRouter.use(requireAuth, requireRole("OWNER"));

ownerRouter.get("/dashboard", async (req, res, next) => {
  try {
    const orderBy = buildSort(req.query.sortBy, req.query.sortDir, sortMaps.ratings);
    const stores = await query(
      `SELECT s.id, s.name, s.address, round(avg(r.score)::numeric, 2) AS average_rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = $1
       GROUP BY s.id
       ORDER BY s.name ASC`,
      [req.user.id]
    );

    const ratings = await query(
      `SELECT r.id, r.score, r.updated_at, s.name AS store_name, u.name, u.email, u.address
       FROM ratings r
       JOIN stores s ON s.id = r.store_id
       JOIN users u ON u.id = r.user_id
       WHERE s.owner_id = $1
       ORDER BY ${orderBy}`,
      [req.user.id]
    );

    res.json({ stores: stores.rows, ratings: ratings.rows });
  } catch (error) {
    next(error);
  }
});
