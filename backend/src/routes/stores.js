import express from "express";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { addFilter, buildSort, sortMaps } from "../utils/sql.js";
import { hasErrors, validateRating } from "../utils/validators.js";

export const storesRouter = express.Router();

storesRouter.use(requireAuth);

storesRouter.get("/", requireRole("USER", "ADMIN"), async (req, res, next) => {
  try {
    const params = [req.user.id];
    const filters = [];
    addFilter(filters, params, "s.name", req.query.name);
    addFilter(filters, params, "s.address", req.query.address);
    const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
    const orderBy = buildSort(req.query.sortBy, req.query.sortDir, sortMaps.stores);

    const result = await query(
      `SELECT s.id, s.name, s.email, s.address,
        round(avg(all_ratings.score)::numeric, 2) AS rating,
        my_rating.score AS user_rating
       FROM stores s
       LEFT JOIN ratings all_ratings ON all_ratings.store_id = s.id
       LEFT JOIN ratings my_rating ON my_rating.store_id = s.id AND my_rating.user_id = $1
       ${where}
       GROUP BY s.id, my_rating.score
       ORDER BY ${orderBy}`,
      params
    );
    res.json({ stores: result.rows });
  } catch (error) {
    next(error);
  }
});

storesRouter.put("/:storeId/rating", requireRole("USER"), async (req, res, next) => {
  try {
    const errors = validateRating(req.body.score);
    if (hasErrors(errors)) return res.status(400).json({ errors });

    const result = await query(
      `INSERT INTO ratings (store_id, user_id, score)
       VALUES ($1, $2, $3)
       ON CONFLICT (store_id, user_id)
       DO UPDATE SET score = EXCLUDED.score, updated_at = now()
       RETURNING id, store_id, user_id, score`,
      [req.params.storeId, req.user.id, Number(req.body.score)]
    );
    res.json({ rating: result.rows[0] });
  } catch (error) {
    next(error);
  }
});
