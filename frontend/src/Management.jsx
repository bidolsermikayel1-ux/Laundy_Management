
import { useEffect, useState } from "react";
import "./Management.css";

const API = "http://localhost:5000/api";

async function api(path, options = {}) {
    let response;

    try {
        response = await fetch(`${API}${path}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...options.headers
            }
        });
    } catch {
        throw new Error("Cannot connect to LaundryOS backend. Make sure port 5000 is running.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || `Request failed: ${response.status}`);
    }

    return data;
}

function money(value) {
    return `₱${Number(value || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function date(value) {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-PH");
}

export default function Management({ page }) {
    const [payments, setPayments] = useState([]);
    const [orders, setOrders] = useState([]);
    const [reports, setReports] = useState([]);
    const [users, setUsers] = useState([]);
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [paymentForm, setPaymentForm] = useState({
        order_id: "",
        amount: "",
        payment_method: "Cash",
        payment_status: "Paid"
    });

    const [userForm, setUserForm] = useState({
        id: "",
        name: "",
        email: "",
        password: "",
        role: "Staff",
        status: "Active"
    });

    const [serviceForm, setServiceForm] = useState({
        id: "",
        name: "",
        description: "",
        price_per_kg: ""
    });

    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    async function loadPayments() {
        const [paymentData, orderData] = await Promise.all([
            api("/payments"),
            api("/orders")
        ]);

        setPayments(paymentData);
        setOrders(orderData);
    }

    async function loadReports() {
        const params = new URLSearchParams();

        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);

        const result = await api(`/reports${params.toString() ? `?${params}` : ""}`);
        setReports(result);
    }

    async function loadUsers() {
        setUsers(await api("/users"));
    }

    async function loadServices() {
        setServices(await api("/services"));
    }

    async function refresh() {
        setError("");
        setNotice("");
        setLoading(true);

        try {
            if (page === "Payment History") await loadPayments();
            if (page === "Reports") await loadReports();
            if (page === "User Management") await loadUsers();
            if (page === "Settings") await loadServices();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        refresh();
    }, [page]);

    async function recordPayment(event) {
        event.preventDefault();
        setError("");
        setNotice("");

        try {
            await api("/payments", {
                method: "POST",
                body: JSON.stringify({
                    ...paymentForm,
                    order_id: Number(paymentForm.order_id),
                    amount: Number(paymentForm.amount)
                })
            });

            setPaymentForm({
                order_id: "",
                amount: "",
                payment_method: "Cash",
                payment_status: "Paid"
            });

            setNotice("Payment recorded successfully.");
            await loadPayments();
        } catch (err) {
            setError(err.message);
        }
    }

    async function deletePayment(id) {
        if (!window.confirm("Delete this payment record?")) return;

        try {
            await api(`/payments/${id}`, { method: "DELETE" });
            setNotice("Payment deleted successfully.");
            await loadPayments();
        } catch (err) {
            setError(err.message);
        }
    }

    function selectPaymentOrder(id) {
        const order = orders.find(item => String(item.id) === String(id));

        setPaymentForm(current => ({
            ...current,
            order_id: id,
            amount: order && current.payment_status === "Paid"
                ? String(order.total_amount)
                : current.amount
        }));
    }

    function changePaymentStatus(status) {
        const order = orders.find(item => String(item.id) === String(paymentForm.order_id));

        setPaymentForm(current => ({
            ...current,
            payment_status: status,
            amount: status === "Unpaid"
                ? "0"
                : status === "Paid" && order
                    ? String(order.total_amount)
                    : status === "Partial" && order
                        ? String(Math.max(1, Number(order.total_amount) / 2))
                        : current.amount
        }));
    }

    async function saveUser(event) {
        event.preventDefault();
        setError("");
        setNotice("");

        try {
            const editing = Boolean(userForm.id);
            const payload = {
                name: userForm.name,
                email: userForm.email,
                role: userForm.role,
                status: userForm.status
            };

            if (userForm.password) payload.password = userForm.password;

            if (editing) {
                await api(`/users/${userForm.id}`, {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });
            } else {
                await api("/users", {
                    method: "POST",
                    body: JSON.stringify({
                        ...payload,
                        password: userForm.password
                    })
                });
            }

            setUserForm({
                id: "",
                name: "",
                email: "",
                password: "",
                role: "Staff",
                status: "Active"
            });

            setNotice(editing ? "User updated successfully." : "User created successfully.");
            await loadUsers();
        } catch (err) {
            setError(err.message);
        }
    }

    function editUser(user) {
        setUserForm({
            id: user.id,
            name: user.name,
            email: user.email,
            password: "",
            role: user.role,
            status: user.status
        });
        setError("");
        setNotice("");
    }

    async function deleteUser(id) {
        if (!window.confirm("Delete this user account?")) return;

        try {
            await api(`/users/${id}`, { method: "DELETE" });
            setNotice("User deleted successfully.");
            await loadUsers();
        } catch (err) {
            setError(err.message);
        }
    }

    async function saveService(event) {
        event.preventDefault();
        setError("");
        setNotice("");

        try {
            const editing = Boolean(serviceForm.id);
            const payload = {
                name: serviceForm.name,
                description: serviceForm.description,
                price_per_kg: Number(serviceForm.price_per_kg)
            };

            await api(editing ? `/services/${serviceForm.id}` : "/services", {
                method: editing ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });

            setServiceForm({
                id: "",
                name: "",
                description: "",
                price_per_kg: ""
            });

            setNotice(editing ? "Service updated successfully." : "Service added successfully.");
            await loadServices();
        } catch (err) {
            setError(err.message);
        }
    }

    function editService(service) {
        setServiceForm({
            id: service.id,
            name: service.name,
            description: service.description || "",
            price_per_kg: service.price_per_kg
        });
        setError("");
        setNotice("");
    }

    async function deleteService(id) {
        if (!window.confirm("Delete this laundry service?")) return;

        try {
            await api(`/services/${id}`, { method: "DELETE" });
            setNotice("Service deleted successfully.");
            await loadServices();
        } catch (err) {
            setError(err.message);
        }
    }

    async function exportReports() {
        try {
            const data = await api("/reports");
            const headers = [
                "Order ID",
                "Customer",
                "Phone",
                "Service",
                "Weight",
                "Total",
                "Status",
                "Order Date"
            ];

            const rows = data.map(item => [
                item.id,
                item.customer_name,
                item.customer_phone,
                item.service_name,
                item.weight,
                item.total_amount,
                item.status,
                item.order_date
            ]);

            const csv = [headers, ...rows]
                .map(row => row.map(value =>
                    `"${String(value ?? "").replaceAll('"', '""')}"`
                ).join(","))
                .join("\n");

            const blob = new Blob(["\uFEFF" + csv], {
                type: "text/csv;charset=utf-8;"
            });

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "LaundryOS-Reports.csv";
            link.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            setError(err.message);
        }
    }

    const completedRevenue = reports
        .filter(item => item.status === "Completed")
        .reduce((sum, item) => sum + Number(item.total_amount), 0);

    const totalWeight = reports.reduce(
        (sum, item) => sum + Number(item.weight), 0
    );

    return (
        <section className="management-page">
            <div className="management-heading">
                <div>
                    <span className="management-eyebrow">LAUNDRYOS WORKSPACE</span>
                    <h1>{page}</h1>
                    <p>Manage your laundry business records.</p>
                </div>
                <button className="management-button secondary" onClick={refresh}>
                    Refresh
                </button>
            </div>

            {error && <div className="management-alert error">{error}</div>}
            {notice && <div className="management-alert success">{notice}</div>}
            {loading && <div className="management-loading">Loading records...</div>}

            {page === "Payment History" && (
                <>
                    <div className="management-panel">
                        <h2>Record New Payment</h2>
                        <form className="management-form" onSubmit={recordPayment}>
                            <label>
                                Laundry Order
                                <select
                                    required
                                    value={paymentForm.order_id}
                                    onChange={event => selectPaymentOrder(event.target.value)}
                                >
                                    <option value="">Select an order</option>
                                    {orders.map(order => (
                                        <option key={order.id} value={order.id}>
                                            Order #{order.id} — {order.customer_name || `Customer ${order.customer_id}`} — {money(order.total_amount)}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label>
                                Amount
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    required
                                    value={paymentForm.amount}
                                    onChange={event => setPaymentForm({
                                        ...paymentForm,
                                        amount: event.target.value
                                    })}
                                />
                            </label>

                            <label>
                                Payment Method
                                <select
                                    value={paymentForm.payment_method}
                                    onChange={event => setPaymentForm({
                                        ...paymentForm,
                                        payment_method: event.target.value
                                    })}
                                >
                                    <option>Cash</option>
                                    <option>GCash</option>
                                    <option>Bank Transfer</option>
                                </select>
                            </label>

                            <label>
                                Payment Status
                                <select
                                    value={paymentForm.payment_status}
                                    onChange={event => changePaymentStatus(event.target.value)}
                                >
                                    <option>Paid</option>
                                    <option>Partial</option>
                                    <option>Unpaid</option>
                                </select>
                            </label>

                            <button className="management-button primary" type="submit">
                                Record Payment
                            </button>
                        </form>
                    </div>

                    <div className="management-panel">
                        <h2>Payment Transactions</h2>
                        <div className="management-table-wrap">
                            <table className="management-table">
                                <thead>
                                    <tr>
                                        <th>Payment</th>
                                        <th>Customer</th>
                                        <th>Order</th>
                                        <th>Amount</th>
                                        <th>Method</th>
                                        <th>Status</th>
                                        <th>Date</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {payments.map(payment => (
                                        <tr key={payment.id}>
                                            <td>#{payment.id}</td>
                                            <td>{payment.customer_name}</td>
                                            <td>#{payment.order_id}</td>
                                            <td>{money(payment.amount)}</td>
                                            <td>{payment.payment_method}</td>
                                            <td><span className={`management-status ${payment.payment_status?.toLowerCase()}`}>{payment.payment_status}</span></td>
                                            <td>{date(payment.payment_date)}</td>
                                            <td>
                                                <button className="management-button danger small" onClick={() => deletePayment(payment.id)}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                    {!payments.length && (
                                        <tr><td colSpan="8" className="management-empty">No payment records found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {page === "Reports" && (
                <>
                    <div className="management-panel">
                        <h2>Report Filters</h2>
                        <div className="management-filters">
                            <label>
                                Start Date
                                <input type="date" value={startDate} onChange={event => setStartDate(event.target.value)} />
                            </label>
                            <label>
                                End Date
                                <input type="date" value={endDate} onChange={event => setEndDate(event.target.value)} />
                            </label>
                            <button className="management-button primary" onClick={loadReports}>Apply Filter</button>
                            <button className="management-button secondary" onClick={() => {
                                setStartDate("");
                                setEndDate("");
                                setTimeout(loadReports, 0);
                            }}>Clear</button>
                            <button className="management-button secondary" onClick={exportReports}>Export CSV</button>
                        </div>
                    </div>

                    <div className="management-stats">
                        <div className="management-stat">
                            <span>Total Orders</span>
                            <strong>{reports.length}</strong>
                        </div>
                        <div className="management-stat">
                            <span>Completed Orders</span>
                            <strong>{reports.filter(item => item.status === "Completed").length}</strong>
                        </div>
                        <div className="management-stat">
                            <span>Completed Revenue</span>
                            <strong>{money(completedRevenue)}</strong>
                        </div>
                        <div className="management-stat">
                            <span>Total Weight</span>
                            <strong>{totalWeight.toFixed(2)} kg</strong>
                        </div>
                    </div>

                    <div className="management-panel">
                        <h2>Order Report</h2>
                        <div className="management-table-wrap">
                            <table className="management-table">
                                <thead>
                                    <tr>
                                        <th>Order</th>
                                        <th>Customer</th>
                                        <th>Service</th>
                                        <th>Weight</th>
                                        <th>Total</th>
                                        <th>Status</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reports.map(item => (
                                        <tr key={item.id}>
                                            <td>#{item.id}</td>
                                            <td>{item.customer_name}</td>
                                            <td>{item.service_name}</td>
                                            <td>{Number(item.weight).toFixed(2)} kg</td>
                                            <td>{money(item.total_amount)}</td>
                                            <td>{item.status}</td>
                                            <td>{date(item.order_date)}</td>
                                        </tr>
                                    ))}
                                    {!reports.length && (
                                        <tr><td colSpan="7" className="management-empty">No orders found for this period.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {page === "User Management" && (
                <>
                    <div className="management-panel">
                        <h2>{userForm.id ? "Edit User" : "Create User"}</h2>
                        <form className="management-form" onSubmit={saveUser}>
                            <label>
                                Full Name
                                <input required value={userForm.name} onChange={event => setUserForm({ ...userForm, name: event.target.value })} />
                            </label>
                            <label>
                                Email Address
                                <input type="email" required value={userForm.email} onChange={event => setUserForm({ ...userForm, email: event.target.value })} />
                            </label>
                            <label>
                                {userForm.id ? "New Password (optional)" : "Password"}
                                <input
                                    type="password"
                                    required={!userForm.id}
                                    minLength="8"
                                    value={userForm.password}
                                    onChange={event => setUserForm({ ...userForm, password: event.target.value })}
                                />
                            </label>
                            <label>
                                Role
                                <select value={userForm.role} onChange={event => setUserForm({ ...userForm, role: event.target.value })}>
                                    <option>Staff</option>
                                    <option>Admin</option>
                                </select>
                            </label>
                            {userForm.id && (
                                <label>
                                    Account Status
                                    <select value={userForm.status} onChange={event => setUserForm({ ...userForm, status: event.target.value })}>
                                        <option>Active</option>
                                        <option>Inactive</option>
                                    </select>
                                </label>
                            )}
                            <div className="management-form-actions">
                                <button className="management-button primary" type="submit">
                                    {userForm.id ? "Save Changes" : "Create User"}
                                </button>
                                {userForm.id && (
                                    <button type="button" className="management-button secondary" onClick={() => setUserForm({
                                        id: "", name: "", email: "", password: "", role: "Staff", status: "Active"
                                    })}>Cancel</button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="management-panel">
                        <h2>System Users</h2>
                        <div className="management-table-wrap">
                            <table className="management-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Created</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map(user => (
                                        <tr key={user.id}>
                                            <td>{user.name}</td>
                                            <td>{user.email}</td>
                                            <td>{user.role}</td>
                                            <td><span className={`management-status ${user.status?.toLowerCase()}`}>{user.status}</span></td>
                                            <td>{date(user.created_at)}</td>
                                            <td className="management-actions">
                                                <button className="management-button secondary small" onClick={() => editUser(user)}>Edit</button>
                                                <button className="management-button danger small" onClick={() => deleteUser(user.id)}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                    {!users.length && (
                                        <tr><td colSpan="6" className="management-empty">No users found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {page === "Settings" && (
                <>
                    <div className="management-panel">
                        <h2>{serviceForm.id ? "Edit Laundry Service" : "Add Laundry Service"}</h2>
                        <form className="management-form" onSubmit={saveService}>
                            <label>
                                Service Name
                                <input required value={serviceForm.name} onChange={event => setServiceForm({ ...serviceForm, name: event.target.value })} />
                            </label>
                            <label>
                                Description
                                <input value={serviceForm.description} onChange={event => setServiceForm({ ...serviceForm, description: event.target.value })} />
                            </label>
                            <label>
                                Price per KG
                                <input type="number" min="0.01" step="0.01" required value={serviceForm.price_per_kg} onChange={event => setServiceForm({ ...serviceForm, price_per_kg: event.target.value })} />
                            </label>
                            <div className="management-form-actions">
                                <button className="management-button primary" type="submit">
                                    {serviceForm.id ? "Save Changes" : "Add Service"}
                                </button>
                                {serviceForm.id && (
                                    <button type="button" className="management-button secondary" onClick={() => setServiceForm({
                                        id: "", name: "", description: "", price_per_kg: ""
                                    })}>Cancel</button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="management-panel">
                        <h2>Laundry Services</h2>
                        <div className="management-table-wrap">
                            <table className="management-table">
                                <thead>
                                    <tr>
                                        <th>Service</th>
                                        <th>Description</th>
                                        <th>Price per KG</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {services.map(service => (
                                        <tr key={service.id}>
                                            <td>{service.name}</td>
                                            <td>{service.description || "—"}</td>
                                            <td>{money(service.price_per_kg)}</td>
                                            <td className="management-actions">
                                                <button className="management-button secondary small" onClick={() => editService(service)}>Edit</button>
                                                <button className="management-button danger small" onClick={() => deleteService(service.id)}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                    {!services.length && (
                                        <tr><td colSpan="4" className="management-empty">No laundry services found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
