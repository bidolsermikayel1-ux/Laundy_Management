
const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                p.id,
                p.laundry_order_id AS order_id,
                p.amount,
                p.payment_method,
                p.reference_number,
                p.paid_at AS payment_date,
                o.total_amount,
                c.name AS customer_name,
                c.phone AS customer_phone,
                CASE
                    WHEN COALESCE(payment_totals.total_paid, 0) >= o.total_amount THEN 'Paid'
                    ELSE 'Partial'
                END AS payment_status
            FROM payments p
            INNER JOIN laundry_orders o
                ON p.laundry_order_id = o.id
            INNER JOIN customers c
                ON o.customer_id = c.id
            LEFT JOIN (
                SELECT
                    laundry_order_id,
                    SUM(amount) AS total_paid
                FROM payments
                GROUP BY laundry_order_id
            ) payment_totals
                ON payment_totals.laundry_order_id = o.id
            ORDER BY p.paid_at DESC, p.id DESC
        `);

        res.json(rows);
    } catch (error) {
        console.error("Payments:", error);
        res.status(500).json({
            message: "Unable to load payments.",
            error: error.message
        });
    }
});

router.post("/", async (req, res) => {
    const connection = await db.getConnection();

    try {
        const {
            order_id,
            laundry_order_id,
            amount,
            payment_method
        } = req.body;

        const orderId = Number(order_id || laundry_order_id);
        const paymentAmount = Number(amount);

        const allowedMethods = [
            "Cash",
            "GCash",
            "Maya",
            "Bank Transfer"
        ];

        if (!Number.isInteger(orderId) || orderId < 1) {
            return res.status(400).json({
                message: "Select a valid order."
            });
        }

        if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
            return res.status(400).json({
                message: "Enter a valid payment amount."
            });
        }

        if (!allowedMethods.includes(payment_method)) {
            return res.status(400).json({
                message: "Invalid payment method."
            });
        }

        await connection.beginTransaction();

        const [orders] = await connection.query(
            "SELECT id, total_amount FROM laundry_orders WHERE id = ? FOR UPDATE",
            [orderId]
        );

        if (!orders.length) {
            await connection.rollback();
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const [paidRows] = await connection.query(
            `SELECT COALESCE(SUM(amount), 0) AS total_paid
             FROM payments
             WHERE laundry_order_id = ?`,
            [orderId]
        );

        const total = Number(orders[0].total_amount);
        const paid = Number(paidRows[0].total_paid);
        const balance = Math.max(total - paid, 0);

        if (paymentAmount > balance) {
            await connection.rollback();
            return res.status(400).json({
                message: "Payment amount cannot exceed the remaining balance."
            });
        }

        const [result] = await connection.query(
            `INSERT INTO payments
             (laundry_order_id, amount, payment_method, paid_at)
             VALUES (?, ?, ?, NOW())`,
            [orderId, paymentAmount, payment_method]
        );

        await connection.commit();

        res.status(201).json({
            message: "Payment recorded successfully.",
            id: result.insertId
        });
    } catch (error) {
        await connection.rollback();
        console.error("Create payment:", error);

        res.status(500).json({
            message: "Unable to record payment.",
            error: error.message
        });
    } finally {
        connection.release();
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM payments WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Payment not found."
            });
        }

        res.json({
            message: "Payment deleted successfully."
        });
    } catch (error) {
        console.error("Delete payment:", error);

        res.status(500).json({
            message: "Unable to delete payment.",
            error: error.message
        });
    }
});

module.exports = router;
