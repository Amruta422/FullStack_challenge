import express from "express";
import bcrypt from "bcryptjs";
import { query } from "../db/index.js";
import { signToken, requireAuth } from "../middleware/auth.js";
import { hasErrors, validatePassword, validateUserPayload } from "../utils/validators.js";

export const authRouter = express.Router();

authRouter.post("/signup", async (req, res, next) => {
  try {
    const errors = validateUserPayload(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, 'USER')
       RETURNING id, name, email, address, role`,
      [req.body.name.trim(), req.body.email.toLowerCase(), passwordHash, req.body.address.trim()]
    );

    const user = result.rows[0];
    res.status(201).json({ user, token: signToken(user) });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Email already exists." });
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const result = await query("SELECT * FROM users WHERE email = $1", [String(req.body.email || "").toLowerCase()]);
    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(req.body.password || "", user.password_hash))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
      role: user.role
    };

    res.json({ user: safeUser, token: signToken(safeUser) });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const result = await query("SELECT id, name, email, address, role FROM users WHERE id = $1", [req.user.id]);
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

authRouter.put("/password", requireAuth, async (req, res, next) => {
  try {
    const errors = validatePassword(req.body.password);
    if (hasErrors(errors)) return res.status(400).json({ errors });

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    await query("UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2", [passwordHash, req.user.id]);
    res.json({ message: "Password updated." });
  } catch (error) {
    next(error);
  }
});
