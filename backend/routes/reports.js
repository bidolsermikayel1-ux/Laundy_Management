
const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/", async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        let sql = `
            SELECT
                o.id,
                o.customer_id,
                o.service AS service_name,
                o.weight,
                o.price_per_kg,
                o.total_amount,
                o.status,
                o.order_date,
                c.name AS customer_name,
                c.phone AS customer_phone
            FROM laundry_orders o
            INNER JOIN customers c ON o.customer_id = c.id
            WHERE 1 = 1
        `;

        const params = [];

        if (startDate) {
            sql += " AND o.order_date >= ?";
            params.push(`${startDate} 00:00:00`);
        }

        if (endDate) {
            sql += " AND o.order_date < DATE_ADD(?, INTERVAL 1 DAY)";
            params.push(`${endDate} 00:00:00`);
        }

        sql += " ORDER BY o.order_date DESC";

        const [orders] = await db.query(sql, params);

        res.json(orders);
    } catch (error) {
        console.error("Reports:", error);
        res.status(500).json({
            message: "Unable to generate reports."
        });
    }
});

module.exports = router;
