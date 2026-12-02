
const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/", async (req, res) => {
    try {
        const [services] = await db.query(
            `SELECT id, name, price_per_kg, created_at, updated_at
             FROM laundry_services
             ORDER BY id DESC`
        );

        res.json(services);
    } catch (error) {
        console.error("Services:", error);
        res.status(500).json({ message: "Unable to load services." });
    }
});

router.post("/", async (req, res) => {
    try {
        const { name, price_per_kg } = req.body;
        const price = Number(price_per_kg);

        if (!name?.trim() || !Number.isFinite(price) || price <= 0) {
            return res.status(400).json({
                message: "Enter a valid name and price."
            });
        }

        const [result] = await db.query(
            `INSERT INTO laundry_services (name, price_per_kg)
             VALUES (?, ?)`,
            [name.trim(), price]
        );

        res.status(201).json({
            message: "Service added successfully.",
            id: result.insertId
        });
    } catch (error) {
        console.error("Create service:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "A service with this name already exists."
            });
        }

        res.status(500).json({ message: "Unable to add service." });
    }
});

router.put("/:id", async (req, res) => {
    try {
        const { name, price_per_kg } = req.body;
        const price = Number(price_per_kg);

        if (!name?.trim() || !Number.isFinite(price) || price <= 0) {
            return res.status(400).json({
                message: "Enter a valid name and price."
            });
        }

        const [result] = await db.query(
            `UPDATE laundry_services
             SET name = ?, price_per_kg = ?
             WHERE id = ?`,
            [name.trim(), price, req.params.id]
        );

        if (!result.affectedRows) {
            const [check] = await db.query(
                "SELECT id FROM laundry_services WHERE id = ?",
                [req.params.id]
            );

            if (!check.length) {
                return res.status(404).json({
                    message: "Service not found."
                });
            }
        }

        res.json({ message: "Service updated successfully." });
    } catch (error) {
        console.error("Update service:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "A service with this name already exists."
            });
        }

        res.status(500).json({ message: "Unable to update service." });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM laundry_services WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Service not found."
            });
        }

        res.json({ message: "Service deleted successfully." });
    } catch (error) {
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                message: "This service is used by existing orders and cannot be deleted."
            });
        }

        console.error("Delete service:", error);
        res.status(500).json({ message: "Unable to delete service." });
    }
});

module.exports = router;
