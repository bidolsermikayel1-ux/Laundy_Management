
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/"
};

const authenticate = async (req, res, next) => {
    try {
        const token = req.cookies?.laundryos_token;

        if (!token) {
            return res.status(401).json({ message: "Please log in to continue." });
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
            res.clearCookie("laundryos_token", cookieOptions);

            return res.status(401).json({ message: "Your account is inactive or unavailable." });
        }

        const user = users[0];

        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: String(user.role).toLowerCase() === "admin" ? "Admin" : "Staff"
        };

        next();
    } catch (error) {
        return res.status(401).json({ message: "Your session has expired. Please log in again." });
    }
};

const requireAdmin = (req, res, next) => {
    if (req.user?.role !== "Admin") {
        return res.status(403).json({ message: "Administrator access is required." });
    }

    next();
};

module.exports = { authenticate, requireAdmin };
