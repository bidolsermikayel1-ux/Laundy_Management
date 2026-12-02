
const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/options", async (req, res) => {
    try {
        const [services] = await db.query(
            `SELECT id, name, price_per_kg, NULL AS description
             FROM laundry_services
             ORDER BY price_per_kg DESC`
        );

        res.json({ services });
    } catch (error) {
        console.error("Order Options Error:", error);
        res.status(500).json({
            message: "Failed to fetch order options",
            error: error.message
        });
    }
});

router.get("/", async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT
                o.id,
                o.customer_id,
                NULL AS service_id,
                o.service,
                o.service AS service_name,
                o.weight,
                o.price_per_kg,
                o.total_amount,
                o.status,
                o.order_date,
                NULL AS pickup_date,
                c.name AS customer_name,
                c.phone AS customer_phone
            FROM laundry_orders o
            JOIN customers c ON o.customer_id = c.id
            ORDER BY o.id DESC
        `);

        res.json(orders);
    } catch (error) {
        console.error("Orders Error:", error);
        res.status(500).json({
            message: "Failed to fetch laundry orders",
            error: error.message
        });
    }
});

router.post("/", async (req, res) => {
    let connection;

    try {
        const {
            customer_name,
            phone,
            service_id,
            weight,
            order_date
        } = req.body;

        const customerName = String(customer_name || "").trim();
        const customerPhone = String(phone || "").trim();
        const serviceId = Number(service_id);
        const orderWeight = Number(weight);

        if (
            !customerName ||
            !customerPhone ||
            !Number.isInteger(serviceId) ||
            serviceId < 1 ||
            !Number.isFinite(orderWeight) ||
            orderWeight <= 0 ||
            !order_date
        ) {
            return res.status(400).json({
                message: "Please complete all fields with valid information"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [services] = await connection.query(
            "SELECT id, name, price_per_kg FROM laundry_services WHERE id = ?",
            [serviceId]
        );

        if (!services.length) {
            await connection.rollback();
            return res.status(404).json({
                message: "Laundry service not found"
            });
        }

        const [customers] = await connection.query(
            "SELECT id FROM customers WHERE phone = ? LIMIT 1",
            [customerPhone]
        );

        let customerId;

        if (customers.length) {
            customerId = customers[0].id;

            await connection.query(
                "UPDATE customers SET name = ? WHERE id = ?",
                [customerName, customerId]
            );
        } else {
            const [customerResult] = await connection.query(
                "INSERT INTO customers (name, phone) VALUES (?, ?)",
                [customerName, customerPhone]
            );

            customerId = customerResult.insertId;
        }

        const price = Number(services[0].price_per_kg);
        const total = Number((orderWeight * price).toFixed(2));

        const [result] = await connection.query(
            `INSERT INTO laundry_orders
            (customer_id, service, weight, price_per_kg, total_amount, status, order_date)
            VALUES (?, ?, ?, ?, ?, 'Pending', ?)`,
            [
                customerId,
                services[0].name,
                orderWeight,
                price,
                total,
                order_date
            ]
        );

        await connection.commit();

        res.status(201).json({
            message: "Laundry order created successfully",
            id: result.insertId,
            total_amount: total
        });
    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Create Order Error:", error);

        res.status(500).json({
            message: "Failed to create laundry order",
            error: error.message
        });
    } finally {
        if (connection) connection.release();
    }
});

router.put("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Washing",
            "Drying",
            "Ready for Pickup",
            "Completed",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const [result] = await db.query(
            "UPDATE laundry_orders SET status = ? WHERE id = ?",
            [status, req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Laundry order not found"
            });
        }

        res.json({
            message: "Order status updated successfully"
        });
    } catch (error) {
        console.error("Update Order Error:", error);

        res.status(500).json({
            message: "Failed to update order status",
            error: error.message
        });
    }
});

module.exports = router;
