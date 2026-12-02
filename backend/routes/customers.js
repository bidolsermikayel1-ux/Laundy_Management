
const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/", async (req, res) => {
    try {
        const search = req.query.search || "";

        const [customers] = await db.query(
            `SELECT * FROM customers
            WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?
            ORDER BY id DESC`,
            [`%${search}%`, `%${search}%`, `%${search}%`]
        );

        res.json(customers);
    } catch (error) {
        console.error("Customers Fetch Error:", error);
        res.status(500).json({
            message: "Failed to fetch customers",
            error: error.message
        });
    }
});

router.post("/", async (req, res) => {
    try {
        const { name, phone, email, address } = req.body;

        if (!name || !phone) {
            return res.status(400).json({
                message: "Name and phone are required"
            });
        }

        const [result] = await db.query(
            "INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)",
            [name, phone, email || null, address || null]
        );

        res.status(201).json({
            message: "Customer created successfully",
            id: result.insertId
        });
    } catch (error) {
        console.error("Customer Creation Error:", error);
        res.status(500).json({
            message: "Failed to create customer",
            error: error.message,
            code: error.code
        });
    }
});

router.put("/:id", async (req, res) => {
    try {
        const { name, phone, email, address } = req.body;

        if (!name || !phone) {
            return res.status(400).json({
                message: "Name and phone are required"
            });
        }

        const [result] = await db.query(
            "UPDATE customers SET name = ?, phone = ?, email = ?, address = ? WHERE id = ?",
            [name, phone, email || null, address || null, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Customer not found" });
        }

        res.json({ message: "Customer updated successfully" });
    } catch (error) {
        console.error("Customer Update Error:", error);
        res.status(500).json({ message: "Failed to update customer" });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM customers WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Customer not found" });
        }

        res.json({ message: "Customer deleted successfully" });
    } catch (error) {
        console.error("Customer Delete Error:", error);

        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                message: "Cannot delete a customer with existing laundry orders"
            });
        }

        res.status(500).json({ message: "Failed to delete customer" });
    }
});

module.exports = router;
