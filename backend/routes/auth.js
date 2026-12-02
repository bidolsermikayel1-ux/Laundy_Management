
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 8 * 60 * 60 * 1000,
    path: "/"
};

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email?.trim() || !password) {
            return res.status(400).json({ message: "Enter your email and password." });
        }

        const [users] = await db.query(
            `SELECT id, name, email, password, role, status
             FROM users
             WHERE email = ?
             LIMIT 1`,
            [email.trim().toLowerCase()]
        );

        if (!users.length) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const user = users[0];

        if (user.status !== "Active") {
            return res.status(403).json({ message: "Your account is inactive. Contact your administrator." });
        }

        const passwordMatches = await bcrypt.compare(password, user.password);

        if (!passwordMatches) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const role = String(user.role).toLowerCase() === "admin" ? "Admin" : "Staff";

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.cookie("laundryos_token", token, cookieOptions);

        res.json({
            message: "Login successful.",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role
            }
        });
    } catch (error) {
        console.error("Login:", error);
        res.status(500).json({ message: "Unable to log in." });
    }
});

router.get("/me", async (req, res) => {
    try {
        const token = req.cookies?.laundryos_token;

        if (!token) {
            return res.status(401).json({ message: "Not logged in." });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const [users] = await db.query(
            `SELECT id, name, email, role, status
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [decoded.id]
        );

        if (!users.length || users[0].status !== "Active") {
            res.clearCookie("laundryos_token", {
                httpOnly: true,
                secure: isProduction,
                sameSite: isProduction ? "none" : "lax",
                path: "/"
            });

            return res.status(401).json({ message: "Account is inactive or unavailable." });
        }

        const user = users[0];

        res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: String(user.role).toLowerCase() === "admin" ? "Admin" : "Staff"
            }
        });
    } catch (error) {
        res.status(401).json({ message: "Session expired. Please log in again." });
    }
});

router.post("/logout", (req, res) => {
    res.clearCookie("laundryos_token", {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/"
    });

    res.json({ message: "Logged out successfully." });
});

module.exports = router;
