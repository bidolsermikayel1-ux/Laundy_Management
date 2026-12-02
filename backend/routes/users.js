
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const bcrypt = require("bcryptjs");

router.get("/", async (req, res) => {
    try {
        const [users] = await db.query(
            `SELECT id, name, email,
                    CASE
                        WHEN LOWER(role) = 'admin' THEN 'Admin'
                        WHEN LOWER(role) = 'staff' THEN 'Staff'
                        ELSE role
                    END AS role,
                    status, created_at
             FROM users
             ORDER BY id DESC`
        );

        res.json(users);
    } catch (error) {
        console.error("Users:", error);
        res.status(500).json({ message: "Unable to load users." });
    }
});

router.post("/", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name?.trim() || !email?.trim() || !password || !role) {
            return res.status(400).json({ message: "Complete all required fields." });
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters." });
        }

        if (!["Admin", "Staff"].includes(role)) {
            return res.status(400).json({ message: "Invalid role." });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [existing] = await db.query(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existing.length) {
            return res.status(409).json({ message: "Email already exists." });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const [result] = await db.query(
            `INSERT INTO users (name, email, password, role, status)
             VALUES (?, ?, ?, ?, 'Active')`,
            [name.trim(), normalizedEmail, passwordHash, role]
        );

        res.status(201).json({
            message: "User created successfully.",
            id: result.insertId
        });
    } catch (error) {
        console.error("Create user:", error);
        res.status(500).json({ message: "Unable to create user." });
    }
});

router.put("/:id", async (req, res) => {
    try {
        const { name, email, password, role, status } = req.body;

        if (!name?.trim() || !email?.trim() || !role || !status) {
            return res.status(400).json({ message: "Complete all required fields." });
        }

        if (!["Admin", "Staff"].includes(role) ||
            !["Active", "Inactive"].includes(status)) {
            return res.status(400).json({ message: "Invalid role or status." });
        }

        if (password && password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters." });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [existing] = await db.query(
            "SELECT id FROM users WHERE email = ? AND id <> ?",
            [normalizedEmail, req.params.id]
        );

        if (existing.length) {
            return res.status(409).json({ message: "Email is already used." });
        }

        let result;

        if (password) {
            const hash = await bcrypt.hash(password, 12);

            [result] = await db.query(
                `UPDATE users
                 SET name = ?, email = ?, password = ?, role = ?, status = ?
                 WHERE id = ?`,
                [name.trim(), normalizedEmail, hash, role, status, req.params.id]
            );
        } else {
            [result] = await db.query(
                `UPDATE users
                 SET name = ?, email = ?, role = ?, status = ?
                 WHERE id = ?`,
                [name.trim(), normalizedEmail, role, status, req.params.id]
            );
        }

        const [check] = await db.query(
            "SELECT id FROM users WHERE id = ?",
            [req.params.id]
        );

        if (!check.length) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json({ message: "User updated successfully." });
    } catch (error) {
        console.error("Update user:", error);
        res.status(500).json({ message: "Unable to update user." });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM users WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json({ message: "User deleted successfully." });
    } catch (error) {
        console.error("Delete user:", error);
        res.status(500).json({ message: "Unable to delete user." });
    }
});

module.exports = router;
