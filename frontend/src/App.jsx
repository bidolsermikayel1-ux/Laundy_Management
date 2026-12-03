
import { useEffect, useState } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const ORDER_STATUSES = [
  'Pending',
  'Washing',
  'Drying',
  'Ready for Pickup',
  'Completed'
]

const PAYMENT_METHODS = ['Cash', 'GCash', 'Maya', 'Bank Transfer']

const MENU = [
  { name: 'Dashboard', icon: '⌂' },
  { name: 'Orders', icon: '▤' },
  { name: 'Customers', icon: '♙' },
  { name: 'Reports', icon: '▥' },
  { name: 'Payment History', icon: '₱' },
  { name: 'User Management', icon: '♧', adminOnly: true },
  { name: 'Settings', icon: '⚙', adminOnly: true }
]

const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)

const money = value => `₱${Number(value || 0).toFixed(2)}`

const formatDate = value => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

function App() {
  const [page, setPage] = useState('Dashboard')
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)

  const [customers, setCustomers] = useState([])
  const [orders, setOrders] = useState([])
  const [services, setServices] = useState([])
  const [payments, setPayments] = useState([])
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [orderSearch, setOrderSearch] = useState('')
  const [paymentSearch, setPaymentSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [showOrderForm, setShowOrderForm] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [editingUser, setEditingUser] = useState(null)
  const [editingService, setEditingService] = useState(null)
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [showUserForm, setShowUserForm] = useState(false)
  const [showServiceForm, setShowServiceForm] = useState(false)
  const [reportStartDate, setReportStartDate] = useState('')
  const [reportEndDate, setReportEndDate] = useState('')
  const [reportCustomerSearch, setReportCustomerSearch] = useState('')
  const [reportPaymentMethod, setReportPaymentMethod] = useState('All')

  const isAdmin = user?.role === 'Admin'

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: ''
  })

  const [orderForm, setOrderForm] = useState({
    customer_name: '',
    phone: '',
    service_id: '',
    weight: '',
    order_date: today()
  })

  const [paymentForm, setPaymentForm] = useState({
    order_id: '',
    amount: '',
    payment_method: 'Cash',
    payment_status: 'Paid'
  })

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Staff',
    status: 'Active'
  })

  const [serviceForm, setServiceForm] = useState({
    name: '',
    description: '',
    price_per_kg: ''
  })

  const request = async (url, options = {}) => {
    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data.message || data.error || 'Request failed')
    }

    return data
  }

  const loadCustomers = async (query = '') => {
    setLoading(true)

    try {
      const data = await request(
        `/customers?search=${encodeURIComponent(query)}`
      )
      setCustomers(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const loadOrders = async () => {
    setOrdersLoading(true)

    try {
      const data = await request('/orders')
      setOrders(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setOrdersLoading(false)
    }
  }

  const loadOrderOptions = async () => {
    try {
      const data = await request('/orders/options')
      setServices(data.services || [])
    } catch (err) {
      setError(err.message)
    }
  }

  const loadServices = async () => {
    try {
      const data = await request('/services')
      setServices(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    }
  }

  const loadPayments = async () => {
    try {
      const data = await request('/payments')
      setPayments(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    }
  }

  const loadReports = async () => {
    try {
      const params = new URLSearchParams()

      if (reportStartDate) params.append('startDate', reportStartDate)
      if (reportEndDate) params.append('endDate', reportEndDate)

      const query = params.toString()
      const data = await request(`/reports${query ? `?${query}` : ''}`)
      setReports(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    }
  }

  const loadUsers = async () => {
    try {
      const data = await request('/users')
      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    }
  }

  const clearApplicationData = () => {
    setCustomers([])
    setOrders([])
    setServices([])
    setPayments([])
    setReports([])
    setUsers([])
    setModalOpen(false)
    setShowOrderForm(false)
    setShowPaymentForm(false)
    setShowUserForm(false)
    setShowServiceForm(false)
  }

  const handleLogin = async event => {
    event.preventDefault()
    setError('')
    setLoginLoading(true)

    try {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm)
      })

      setUser(data.user)
      setLoginForm({ email: '', password: '' })
      setPage('Dashboard')
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await request('/auth/logout', { method: 'POST' })
    } catch (err) {
      setError(err.message)
    } finally {
      setUser(null)
      setPage('Dashboard')
      clearApplicationData()
      setError('')
    }
  }

  useEffect(() => {
    let active = true

    const checkSession = async () => {
      try {
        const data = await request('/auth/me')

        if (active) {
          setUser(data.user)
        }
      } catch {
        if (active) {
          setUser(null)
        }
      } finally {
        if (active) {
          setAuthLoading(false)
        }
      }
    }

    checkSession()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!user) return
    loadCustomers()
  }, [user])

  useEffect(() => {
    if (!user) return

    const timeout = setTimeout(() => loadCustomers(search), 300)
    return () => clearTimeout(timeout)
  }, [search, user])

  useEffect(() => {
    if (!user) return

    if (!isAdmin && ['User Management', 'Settings'].includes(page)) {
      setPage('Dashboard')
      return
    }

    if (page === 'Dashboard') {
      loadOrders()
      loadPayments()
    }

    if (page === 'Orders') {
      loadOrders()
      loadOrderOptions()
    }

    if (page === 'Payment History') {
      loadPayments()
      loadOrders()
    }

    if (page === 'Reports') {
      loadReports()
      loadPayments()
    }

    if (page === 'User Management' && isAdmin) loadUsers()
    if (page === 'Settings' && isAdmin) loadServices()
  }, [page, user])

  const openAddModal = () => {
    setEditingCustomer(null)
    setForm({ name: '', phone: '', email: '', address: '' })
    setModalOpen(true)
  }

  const openEditModal = customer => {
    setEditingCustomer(customer)
    setForm({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || ''
    })
    setModalOpen(true)
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    try {
      await request(
        editingCustomer
          ? `/customers/${editingCustomer.id}`
          : '/customers',
        {
          method: editingCustomer ? 'PUT' : 'POST',
          body: JSON.stringify(form)
        }
      )

      setModalOpen(false)
      setSearch('')
      await loadCustomers()
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteCustomer = async customer => {
    if (!window.confirm(`Delete ${customer.name}?`)) return

    try {
      await request(`/customers/${customer.id}`, { method: 'DELETE' })
      await loadCustomers(search)
    } catch (err) {
      setError(err.message)
    }
  }

  const openOrderForm = async () => {
    setError('')
    await loadOrderOptions()

    setOrderForm({
      customer_name: '',
      phone: '',
      service_id: '',
      weight: '',
      order_date: today()
    })

    setShowOrderForm(true)
    setPage('Orders')
  }

  const selectedService = services.find(
    service => String(service.id) === String(orderForm.service_id)
  )

  const calculatedTotal =
    selectedService && Number(orderForm.weight) > 0
      ? Number(orderForm.weight) * Number(selectedService.price_per_kg)
      : 0

  const createOrder = async event => {
    event.preventDefault()
    setError('')

    try {
      await request('/orders', {
        method: 'POST',
        body: JSON.stringify(orderForm)
      })

      setShowOrderForm(false)
      setOrderForm({
        customer_name: '',
        phone: '',
        service_id: '',
        weight: '',
        order_date: today()
      })

      await Promise.all([loadOrders(), loadCustomers(), loadPayments()])
    } catch (err) {
      setError(err.message)
    }
  }

  const updateOrderStatus = async (orderId, status) => {
    try {
      await request(`/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      })
      await loadOrders()
    } catch (err) {
      setError(err.message)
    }
  }

  const getOrderPaymentSummary = order => {
    const total = Number(order.total_amount || 0)

    const paid = payments
      .filter(payment =>
        Number(payment.order_id ?? payment.laundry_order_id) === Number(order.id)
      )
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

    const balance = Math.max(total - paid, 0)

    let status = 'Unpaid'

    if (paid >= total && total > 0) {
      status = 'Paid'
    } else if (paid > 0) {
      status = 'Partially Paid'
    }

    return { total, paid, balance, status }
  }

  const printOrderReceipt = order => {
    const summary = getOrderPaymentSummary(order)
    const orderPayments = payments.filter(payment =>
      Number(payment.order_id ?? payment.laundry_order_id) === Number(order.id)
    )

    const escapeHtml = value =>
      String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[character])

    const paymentRows = orderPayments.length
      ? orderPayments.map(payment => `
          <tr>
            <td>${escapeHtml(payment.payment_method || 'Payment')}</td>
            <td>${escapeHtml(formatDate(payment.payment_date || payment.paid_at))}</td>
            <td class="amount">${money(payment.amount)}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="3" class="muted">No payments recorded</td></tr>'

    const weight = Number(order.weight || 0)
    const total = Number(order.total_amount || 0)
    const pricePerKg = weight > 0 ? total / weight : 0
    const receiptWindow = window.open('', '_blank', 'width=720,height=850')

    if (!receiptWindow) {
      setError('Please allow pop-ups to print the receipt.')
      return
    }

    receiptWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>RNG Laundry Receipt #${escapeHtml(order.id)}</title>
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; padding: 32px; color: #172033; font-family: Arial, sans-serif; background: #fff; }
            .receipt { max-width: 620px; margin: 0 auto; }
            .brand { text-align: center; padding-bottom: 22px; border-bottom: 2px solid #172033; }
            .brand-mark { width: 42px; height: 42px; margin: 0 auto 8px; display: grid; place-items: center; border-radius: 12px; background: #172033; color: white; font-size: 24px; font-weight: 800; }
            h1 { margin: 0; font-size: 25px; letter-spacing: 1px; }
            .subtitle { margin-top: 5px; color: #64748b; font-size: 11px; letter-spacing: 2px; }
            .receipt-title { margin: 24px 0 5px; text-align: center; font-size: 18px; font-weight: 700; }
            .receipt-number { text-align: center; color: #64748b; font-size: 13px; }
            .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 24px 0; }
            .meta div { padding: 10px 12px; background: #f4f6f9; border-radius: 8px; }
            .label { display: block; margin-bottom: 5px; color: #64748b; font-size: 10px; text-transform: uppercase; letter-spacing: .8px; }
            .value { font-size: 13px; font-weight: 700; }
            table { width: 100%; border-collapse: collapse; margin: 16px 0; }
            th { padding: 10px 8px; color: #64748b; background: #f4f6f9; font-size: 10px; text-align: left; text-transform: uppercase; }
            td { padding: 11px 8px; border-bottom: 1px solid #e5e9ef; font-size: 13px; }
            .amount { text-align: right; white-space: nowrap; }
            .muted { color: #64748b; text-align: center; }
            .totals { width: 100%; margin-top: 20px; }
            .totals div { display: flex; justify-content: space-between; padding: 7px 0; font-size: 14px; }
            .totals .grand { margin-top: 6px; padding-top: 14px; border-top: 2px solid #172033; font-size: 19px; font-weight: 800; }
            .balance { color: #b45309; font-weight: 700; }
            .status { display: inline-block; margin-top: 16px; padding: 7px 12px; border-radius: 20px; background: #eef2ff; color: #3730a3; font-size: 12px; font-weight: 700; }
            .footer { margin-top: 32px; padding-top: 18px; border-top: 1px dashed #cbd5e1; text-align: center; color: #64748b; font-size: 12px; line-height: 1.7; }
            .print-button { display: block; margin: 24px auto 0; padding: 11px 22px; border: 0; border-radius: 8px; background: #172033; color: white; font-weight: 700; cursor: pointer; }
            @media print { body { padding: 0; } .print-button { display: none; } }
          </style>
        </head>
        <body>
          <main class="receipt">
            <header class="brand">
              <div class="brand-mark">R</div>
              <h1>RNG Laundry</h1>
              <div class="subtitle">LAUNDRY MANAGEMENT SYSTEM</div>
            </header>
            <div class="receipt-title">OFFICIAL RECEIPT</div>
            <div class="receipt-number">Receipt #${escapeHtml(order.id)}</div>
            <section class="meta">
              <div><span class="label">Customer</span><span class="value">${escapeHtml(order.customer_name)}</span></div>
              <div><span class="label">Phone Number</span><span class="value">${escapeHtml(order.customer_phone || order.phone || '—')}</span></div>
              <div><span class="label">Order Date</span><span class="value">${escapeHtml(formatDate(order.order_date))}</span></div>
              <div><span class="label">Order Status</span><span class="value">${escapeHtml(order.status || '—')}</span></div>
            </section>
            <table>
              <thead><tr><th>Service Description</th><th>Weight</th><th class="amount">Unit Price</th><th class="amount">Amount</th></tr></thead>
              <tbody>
                <tr>
                  <td>${escapeHtml(order.service_name || 'Laundry Service')}</td>
                  <td>${weight.toFixed(2)} kg</td>
                  <td class="amount">${money(pricePerKg)}/kg</td>
                  <td class="amount">${money(total)}</td>
                </tr>
              </tbody>
            </table>
            <h3>Payment Details</h3>
            <table>
              <thead><tr><th>Method</th><th>Date</th><th class="amount">Amount</th></tr></thead>
              <tbody>${paymentRows}</tbody>
            </table>
            <section class="totals">
              <div><span>Total Amount</span><strong>${money(summary.total)}</strong></div>
              <div><span>Total Paid</span><strong>${money(summary.paid)}</strong></div>
              <div class="grand"><span>Remaining Balance</span><span class="balance">${money(summary.balance)}</span></div>
            </section>
            <div class="status">Payment Status: ${escapeHtml(summary.status)}</div>
            <footer class="footer">Thank you for choosing RNG Laundry!<br>Please keep this receipt for your records.</footer>
            <button class="print-button" onclick="window.print()">Print Receipt</button>
          </main>
        </body>
      </html>
    `)
    receiptWindow.document.close()
    receiptWindow.focus()
  }

  const openPaymentForm = () => {
    setPaymentForm({
      order_id: '',
      amount: '',
      payment_method: 'Cash',
      payment_status: 'Paid'
    })
    setShowPaymentForm(true)
  }

  const createPayment = async event => {
    event.preventDefault()
    setError('')

    try {
      const selectedOrder = orders.find(
        order => Number(order.id) === Number(paymentForm.order_id)
      )

      if (!selectedOrder) {
        setError('Please select a valid laundry order.')
        return
      }

      const summary = getOrderPaymentSummary(selectedOrder)
      const amount = Number(paymentForm.amount)

      if (!amount || amount <= 0) {
        setError('Enter a valid payment amount.')
        return
      }

      if (amount > summary.balance) {
        setError('Payment amount cannot be greater than the remaining balance.')
        return
      }

      await request('/payments', {
        method: 'POST',
        body: JSON.stringify({
          order_id: paymentForm.order_id,
          amount,
          payment_method: paymentForm.payment_method
        })
      })

      setShowPaymentForm(false)
      await Promise.all([loadPayments(), loadOrders()])
    } catch (err) {
      setError(err.message)
    }
  }

  const deletePayment = async payment => {
    if (!window.confirm(`Delete payment #${payment.id}?`)) return

    try {
      await request(`/payments/${payment.id}`, { method: 'DELETE' })
      await Promise.all([loadPayments(), loadOrders()])
    } catch (err) {
      setError(err.message)
    }
  }

  const openUserForm = user => {
    if (!isAdmin) return

    setEditingUser(user || null)
    setUserForm({
      name: user?.name || '',
      email: user?.email || '',
      password: '',
      role: user?.role || 'Staff',
      status: user?.status || 'Active'
    })
    setShowUserForm(true)
  }

  const saveUser = async event => {
    event.preventDefault()
    setError('')

    if (!isAdmin) return

    try {
      const body = { ...userForm }
      if (!body.password) delete body.password

      await request(
        editingUser ? `/users/${editingUser.id}` : '/users',
        {
          method: editingUser ? 'PUT' : 'POST',
          body: JSON.stringify(body)
        }
      )

      setShowUserForm(false)
      setEditingUser(null)
      await loadUsers()
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteUser = async user => {
    if (!isAdmin) return
    if (!window.confirm(`Delete user ${user.name}?`)) return

    try {
      await request(`/users/${user.id}`, { method: 'DELETE' })
      await loadUsers()
    } catch (err) {
      setError(err.message)
    }
  }

  const openServiceForm = service => {
    if (!isAdmin) return

    setEditingService(service || null)
    setServiceForm({
      name: service?.name || '',
      description: service?.description || '',
      price_per_kg: service?.price_per_kg ?? ''
    })
    setShowServiceForm(true)
  }

  const saveService = async event => {
    event.preventDefault()
    setError('')

    if (!isAdmin) return

    try {
      await request(
        editingService ? `/services/${editingService.id}` : '/services',
        {
          method: editingService ? 'PUT' : 'POST',
          body: JSON.stringify({
            ...serviceForm,
            price_per_kg: Number(serviceForm.price_per_kg)
          })
        }
      )

      setShowServiceForm(false)
      setEditingService(null)
      await loadServices()
      await loadOrderOptions()
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteService = async service => {
    if (!isAdmin) return
    if (!window.confirm(`Delete ${service.name}?`)) return

    try {
      await request(`/services/${service.id}`, { method: 'DELETE' })
      await loadServices()
    } catch (err) {
      setError(err.message)
    }
  }

  const totalRevenue = orders
    .filter(order => order.status === 'Completed')
    .reduce((total, order) => total + Number(order.total_amount || 0), 0)

  const inProgress = orders.filter(order =>
    ['Pending', 'Washing', 'Drying'].includes(order.status)
  ).length

  const readyOrders = orders.filter(
    order => order.status === 'Ready for Pickup'
  ).length

  const filteredReports = reports.filter(order => {
    const query = reportCustomerSearch.trim().toLowerCase()

    const customerMatches =
      !query ||
      String(order.customer_name || '').toLowerCase().includes(query) ||
      String(order.customer_phone || order.phone || '').toLowerCase().includes(query)

    const orderPayments = payments.filter(payment =>
      Number(payment.order_id ?? payment.laundry_order_id) === Number(order.id)
    )

    const paymentMethodMatches =
      reportPaymentMethod === 'All' ||
      orderPayments.some(payment =>
        String(payment.payment_method || '').toLowerCase() ===
        reportPaymentMethod.toLowerCase()
      )

    return customerMatches && paymentMethodMatches
  })

  const reportRevenue = filteredReports
    .filter(order => order.status === 'Completed')
    .reduce((total, order) => total + Number(order.total_amount || 0), 0)

  const reportCompleted = filteredReports.filter(
    order => order.status === 'Completed'
  ).length

  const paymentTotal = payments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  )

  const dashboardPaymentOrders = orders
    .map(order => {
      const summary = getOrderPaymentSummary(order)
      return { ...order, ...summary }
    })

  const outstandingBalance = dashboardPaymentOrders.reduce(
    (total, order) => total + order.balance,
    0
  )

  const fullyPaidOrders = dashboardPaymentOrders.filter(
    order => order.total > 0 && order.paid >= order.total
  ).length

  const partiallyPaidOrders = dashboardPaymentOrders.filter(
    order => order.paid > 0 && order.balance > 0
  ).length

  const unpaidOrders = dashboardPaymentOrders.filter(
    order => order.paid <= 0
  ).length

  const paymentBreakdown = {
    Cash: payments
      .filter(payment => payment.payment_method === 'Cash')
      .reduce((total, payment) => total + Number(payment.amount || 0), 0),
    GCash: payments
      .filter(payment => payment.payment_method === 'GCash')
      .reduce((total, payment) => total + Number(payment.amount || 0), 0),
    Maya: payments
      .filter(payment => payment.payment_method === 'Maya')
      .reduce((total, payment) => total + Number(payment.amount || 0), 0),
    'Bank Transfer': payments
      .filter(payment => payment.payment_method === 'Bank Transfer')
      .reduce((total, payment) => total + Number(payment.amount || 0), 0)
  }

  const filteredOrders = orders.filter(order => {
    const query = orderSearch.toLowerCase().trim()

    if (!query) return true

    return [
      order.id,
      order.customer_name,
      order.customer_phone,
      order.phone,
      order.service_name,
      order.status
    ].some(value => String(value || '').toLowerCase().includes(query))
  })

  const filteredPayments = payments.filter(payment => {
    const query = paymentSearch.trim().toLowerCase()

    if (!query) return true

    return [
      payment.id,
      payment.order_id,
      payment.laundry_order_id,
      payment.customer_name,
      payment.customer_phone,
      payment.phone,
      payment.payment_method,
      payment.payment_status,
      payment.amount,
      payment.payment_date,
      payment.paid_at
    ].some(value =>
      String(value ?? '').toLowerCase().includes(query)
    )
  })

  const clearReportFilters = async () => {
    setReportCustomerSearch('')
    setReportPaymentMethod('All')
    setReportStartDate('')
    setReportEndDate('')

    try {
      const data = await request('/reports')
      setReports(Array.isArray(data) ? data : [])
      await loadPayments()
    } catch (err) {
      setError(err.message)
    }
  }

  const exportReports = () => {
    const headers = [
      'Order ID',
      'Customer',
      'Service',
      'Weight',
      'Total Amount',
      'Status',
      'Order Date'
    ]

    const rows = filteredReports.map(order => [
      order.id,
      order.customer_name,
      order.service_name,
      order.weight,
      order.total_amount,
      order.status,
      order.order_date
    ])

    const csv = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value ?? '').replaceAll('"', '""')}"`
        ).join(',')
      )
      .join('\n')

    const link = document.createElement('a')
    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    )

    link.href = url
    link.download = 'rng-laundry-report.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  if (authLoading) {
    return (
      <div className="auth-screen">
        <div className="auth-loading">
          <div className="auth-logo">R</div>
          <h2>RNG Laundry</h2>
          <p>Verifying your session...</p>
          <div className="auth-loader" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="auth-screen">
        <div className="auth-glow auth-glow-one" />
        <div className="auth-glow auth-glow-two" />

        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-logo">R</div>
            <div>
              <h1>RNG Laundry</h1>
              <span>LAUNDRY MANAGEMENT SYSTEM</span>
            </div>
          </div>

          <div className="auth-heading">
            <span className="eyebrow">SECURE ACCESS</span>
            <h2>Welcome back</h2>
            <p>Sign in to access your RNG Laundry workspace.</p>
          </div>

          {error && (
            <div className="auth-error">
              <span>{error}</span>
              <button type="button" onClick={() => setError('')}>×</button>
            </div>
          )}

          <form className="auth-form" onSubmit={handleLogin}>
            <label>
              Email Address
              <input
                type="email"
                autoComplete="username"
                placeholder="Enter your registered email"
                value={loginForm.email}
                onChange={event =>
                  setLoginForm({ ...loginForm, email: event.target.value })
                }
                required
              />
            </label>

            <label>
              Password
              <div className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={loginForm.password}
                  onChange={event =>
                    setLoginForm({ ...loginForm, password: event.target.value })
                  }
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="auth-submit"
              disabled={loginLoading}
            >
              {loginLoading ? 'Signing in...' : 'Sign In'}
              <span>→</span>
            </button>
          </form>

          <div className="auth-footer">
            <span className="status-dot" />
            Secure account authentication
          </div>
        </div>

        <div className="auth-bottom-text">
          RNG LAUNDRY MANAGEMENT SYSTEM · SECURE WORKSPACE
        </div>
      </div>
    )
  }

  const visibleMenu = MENU.filter(
    item => !item.adminOnly || isAdmin
  )

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">R</div>
          <div>
            <h2>RNG Laundry</h2>
            <span>MANAGEMENT SYSTEM</span>
          </div>
        </div>

        <div className="menu-label">WORKSPACE</div>

        <nav className="navigation">
          {visibleMenu.map(item => (
            <button
              key={item.name}
              className={`nav-item ${page === item.name ? 'active' : ''}`}
              onClick={() => {
                setPage(item.name)
                setError('')
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.name}</span>
              {page === item.name && <span className="active-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot" />
            System operational
          </div>

          <div className="profile">
            <div className="profile-avatar">
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="profile-details">
              <strong>{user.name}</strong>
              <span>{user.role}</span>
            </div>
            <button
              className="logout-button"
              onClick={handleLogout}
              title="Sign out"
            >
              ↪
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">
              RNG Laundry <span>/</span> {page}
            </div>
            <h1>{page}</h1>
          </div>

          <div className="topbar-right">
            <div className="system-indicator">
              <span className="status-dot" />
              ALL SYSTEMS NORMAL
            </div>
            <div className="top-avatar">
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {error && (
          <div className="alert">
            <span>{error}</span>
            <button onClick={() => setError('')}>×</button>
          </div>
        )}

        {page === 'Dashboard' && (
          <section className="page-content dashboard-page">
            <div className="dashboard-welcome">
              <div>
                <span className="eyebrow">DASHBOARD OVERVIEW</span>
                <h2>Welcome back, {user.name}.</h2>
              </div>
              <span className="admin-badge">{user.role}</span>
            </div>

            <div className="dashboard-section-heading">
              <h3>Order Statistics</h3>
            </div>

            <div className="stats-grid">
              <StatCard icon="▤" label="Total Orders" value={orders.length} note="All recorded orders" />
              <StatCard icon="◷" label="In Progress" value={inProgress} note="Orders being processed" />
              <StatCard icon="✓" label="Ready for Pickup" value={readyOrders} note="Waiting for customers" />
              <StatCard icon="₱" label="Completed Revenue" value={money(totalRevenue)} note="Revenue from completed orders" />
            </div>

            <div className="dashboard-section-heading">
              <h3>Payment Overview</h3>
            </div>

            <div className="stats-grid">
              <StatCard icon="₱" label="Total Payments Collected" value={money(paymentTotal)} note="All recorded payments" />
              <StatCard icon="◷" label="Outstanding Balance" value={money(outstandingBalance)} note="Remaining customer balances" />
              <StatCard icon="✓" label="Fully Paid Orders" value={fullyPaidOrders} note="Completely paid orders" />
              <StatCard icon="◒" label="Partially Paid Orders" value={partiallyPaidOrders} note="Orders with remaining balances" />
              <StatCard icon="○" label="Unpaid Orders" value={unpaidOrders} note="Orders without payments" />
            </div>

            <div className="dashboard-section-heading">
              <h3>Payment Collection Breakdown</h3>
            </div>

            <div className="payment-breakdown-grid">
              {[
                { name: 'Cash', amount: paymentBreakdown.Cash, description: 'Cash payments received', icon: 'cash', className: 'cash' },
                { name: 'GCash', amount: paymentBreakdown.GCash, description: 'Digital wallet payments', icon: 'gcash', className: 'gcash' },
                { name: 'Maya', amount: paymentBreakdown.Maya, description: 'Maya wallet payments', icon: 'maya', className: 'maya' },
                { name: 'Bank Transfer', amount: paymentBreakdown['Bank Transfer'], description: 'Bank deposits received', icon: 'bank', className: 'bank' }
              ].map(method => (
                <div className={`payment-breakdown-card ${method.className}`} key={method.name}>
                  <div className="payment-card-top">
                    <div className="payment-method-icon">
                      <PaymentMethodIcon type={method.icon} />
                    </div>
                    <span className="payment-method-label">{method.name}</span>
                  </div>
                  <div className="payment-card-bottom">
                    <small>{method.description}</small>
                    <strong>{money(method.amount)}</strong>
                  </div>
                </div>
              ))}
            </div>

            <div className="dashboard-section-heading recent-orders-heading">
              <h3>Recent Laundry Orders</h3>
              <button className="text-button" onClick={() => setPage('Orders')}>View all →</button>
            </div>

            <div className="panel recent-orders-panel">
              {ordersLoading ? (
                <div className="empty-state">Loading laundry orders...</div>
              ) : orders.length === 0 ? (
                <div className="empty-state">No laundry orders found.</div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>ORDER ID</th>
                        <th>CUSTOMER</th>
                        <th>SERVICE</th>
                        <th>WEIGHT</th>
                        <th>AMOUNT</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map(order => (
                        <tr key={order.id}>
                          <td>#{order.id}</td>
                          <td>{order.customer_name}</td>
                          <td>{order.service_name}</td>
                          <td>{Number(order.weight || 0).toFixed(2)} kg</td>
                          <td>{money(order.total_amount)}</td>
                          <td><span className="dashboard-status">{order.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {page === 'Customers' && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <span className="eyebrow">CUSTOMER MANAGEMENT</span>
                <h2>Customer Directory</h2>
                <p>Manage your registered customers and their information.</p>
              </div>

              <button className="primary-button" onClick={openAddModal}>
                + Add Customer
              </button>
            </div>

            <div className="panel customer-panel">
              <div className="panel-heading customer-heading">
                <div>
                  <h3>All Customers</h3>
                  <p>{customers.length} customer records found</p>
                </div>

                <div className="search-box">
                  <span>⌕</span>
                  <input
                    type="search"
                    placeholder="Search customers..."
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                  />
                </div>
              </div>

              <CustomerTable
                customers={customers}
                loading={loading}
                onEdit={openEditModal}
                onDelete={deleteCustomer}
              />
            </div>
          </section>
        )}

        {page === 'Orders' && (
          <section className="page-content orders-page">
            <div className="welcome-section">
              <div>
                <h2>Laundry Orders</h2>
                <p>Manage customer laundry orders, payments, and status.</p>
              </div>
              <button className="primary-button" onClick={openOrderForm}>
                + Create New Order
              </button>
            </div>

            {showOrderForm && (
              <div className="panel order-form-panel">
                <div className="order-form-heading">
                  <div>
                    <span className="eyebrow">NEW ORDER REGISTRATION</span>
                    <h2>Create Laundry Order</h2>
                    <p>Enter the customer's information and laundry details.</p>
                  </div>
                  <button type="button" className="secondary-button" onClick={() => setShowOrderForm(false)}>Cancel</button>
                </div>

                <form className="order-form" onSubmit={createOrder}>
                  <div className="order-form-grid">
                    <label className="order-form-field">
                      Customer Name
                      <input required value={orderForm.customer_name} onChange={event => setOrderForm({ ...orderForm, customer_name: event.target.value })} placeholder="Enter customer name" />
                    </label>

                    <label className="order-form-field">
                      Phone Number
                      <input required value={orderForm.phone} onChange={event => setOrderForm({ ...orderForm, phone: event.target.value })} placeholder="Enter phone number" />
                    </label>

                    <label className="order-form-field">
                      Laundry Service
                      <select required value={orderForm.service_id} onChange={event => setOrderForm({ ...orderForm, service_id: event.target.value })}>
                        <option value="">Select Laundry Service</option>
                        {services.map(service => (
                          <option key={service.id} value={service.id}>
                            {service.name} — {money(service.price_per_kg)}/kg
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="order-form-field">
                      Laundry Weight (kg)
                      <input type="number" required min="0.01" step="0.01" value={orderForm.weight} onChange={event => setOrderForm({ ...orderForm, weight: event.target.value })} placeholder="Enter laundry weight" />
                    </label>

                    <label className="order-form-field">
                      Order Date
                      <input type="date" required value={orderForm.order_date} onChange={event => setOrderForm({ ...orderForm, order_date: event.target.value })} />
                    </label>
                  </div>

                  <div className="order-total">
                    <span>Estimated Total Amount</span>
                    <strong>{money(calculatedTotal)}</strong>
                    {selectedService && (
                      <small>{Number(orderForm.weight || 0).toFixed(2)} kg × {money(selectedService.price_per_kg)} per kg</small>
                    )}
                  </div>

                  <div className="order-form-actions">
                    <button type="button" className="secondary-button" onClick={() => setShowOrderForm(false)}>Cancel</button>
                    <button type="submit" className="primary-button" disabled={!services.length}>Save Laundry Order</button>
                  </div>
                </form>
              </div>
            )}

            <div className="panel orders-list-panel">
              <div className="panel-heading orders-list-heading">
                <div>
                  <h3>All Laundry Orders</h3>
                  <p>{filteredOrders.length} order records found</p>
                </div>
                <button className="text-button" onClick={loadOrders}>Refresh ↻</button>
              </div>

              <div className="orders-search-row">
                <div className="search-box">
                  <span>⌕</span>
                  <input
                    type="search"
                    placeholder="Search orders..."
                    value={orderSearch}
                    onChange={event => setOrderSearch(event.target.value)}
                  />
                </div>
                {orderSearch && (
                  <button className="secondary-button" onClick={() => setOrderSearch('')}>Clear</button>
                )}
              </div>

              <OrderTable
                orders={filteredOrders}
                loading={ordersLoading}
                onStatusChange={updateOrderStatus}
                onPrint={printOrderReceipt}
              />
            </div>
          </section>
        )}

        {page === 'Reports' && (
          <section className="page-content reports-page">
            <div className="reports-hero">
              <div className="reports-hero-content">
                <span className="eyebrow">BUSINESS INTELLIGENCE</span>
                <h2>Reports Overview</h2>
                <p>Monitor laundry operations, completed sales, and business performance.</p>
              </div>
              <button className="reports-export-button" onClick={exportReports}>
                <span>↓</span>
                Export CSV
              </button>
            </div>

            <div className="reports-filter-panel">
              <div className="reports-panel-heading">
                <div className="reports-heading-icon">⌕</div>
                <div>
                  <h3>Report Filters</h3>
                  <p>Filter your report by customer, payment method, and order date.</p>
                </div>
              </div>

              <div className="reports-filter-grid">
                <label className="reports-date-field">
                  <span>CUSTOMER NAME OR PHONE</span>
                  <input
                    type="search"
                    placeholder="Search customer..."
                    value={reportCustomerSearch}
                    onChange={event => setReportCustomerSearch(event.target.value)}
                  />
                </label>

                <label className="reports-date-field">
                  <span>PAYMENT METHOD</span>
                  <select
                    value={reportPaymentMethod}
                    onChange={event => setReportPaymentMethod(event.target.value)}
                  >
                    <option value="All">All Payment Methods</option>
                    {PAYMENT_METHODS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </label>

                <label className="reports-date-field">
                  <span>START DATE</span>
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={event => setReportStartDate(event.target.value)}
                  />
                </label>

                <label className="reports-date-field">
                  <span>END DATE</span>
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={event => setReportEndDate(event.target.value)}
                  />
                </label>

                <div className="reports-filter-actions">
                  <button className="reports-apply-button" onClick={loadReports}>
                    Apply Filters
                  </button>
                  <button
                    className="reports-clear-button"
                    onClick={clearReportFilters}
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>

            <div className="reports-stats-heading">
              <div>
                <span className="eyebrow">PERFORMANCE SUMMARY</span>
                <h3>Key Statistics</h3>
              </div>
              <span className="reports-live-indicator">
                <span className="status-dot" />
                REPORT DATA
              </span>
            </div>

            <div className="stats-grid reports-stats-grid">
              <StatCard
                icon="▤"
                label="Orders in Report"
                value={filteredReports.length}
                note="Filtered order records"
              />
              <StatCard
                icon="✓"
                label="Completed Orders"
                value={reportCompleted}
                note="Successfully completed"
              />
              <StatCard
                icon="₱"
                label="Completed Revenue"
                value={money(reportRevenue)}
                note="Completed orders only"
              />
              <StatCard
                icon="◷"
                label="Other Orders"
                value={filteredReports.length - reportCompleted}
                note="Not yet completed"
              />
            </div>

            <div className="reports-table-panel">
              <div className="reports-table-heading">
                <div>
                  <span className="eyebrow">TRANSACTION RECORDS</span>
                  <h3>Order Report</h3>
                  <p>{filteredReports.length} records found</p>
                </div>
                <button className="reports-refresh-button" onClick={() => {
                  loadReports()
                  loadPayments()
                }}>
                  ↻ <span>Refresh</span>
                </button>
              </div>

              <ReportTable reports={filteredReports} />
            </div>
          </section>
        )}

        {page === 'Payment History' && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <span className="eyebrow">FINANCIAL MANAGEMENT</span>
                <h2>Payment History</h2>
                <p>Record and review customer payments.</p>
              </div>
              <button className="primary-button" onClick={openPaymentForm}>+ Record Payment</button>
            </div>

            <div className="stats-grid">
              <StatCard icon="₱" label="Total Payments" value={payments.length} note="Payment records" />
              <StatCard icon="✓" label="Amount Collected" value={money(paymentTotal)} note="Recorded payment amounts" />
              <StatCard icon="▤" label="Paid Transactions" value={payments.filter(payment => payment.payment_status === 'Paid').length} note="Fully paid records" />
              <StatCard icon="◷" label="Partial Payments" value={payments.filter(payment => payment.payment_status === 'Partial').length} note="Partially paid records" />
            </div>

            {showPaymentForm && (
              <div className="panel order-form-panel">
                <div className="order-form-heading">
                  <div>
                    <span className="eyebrow">PAYMENT REGISTRATION</span>
                    <h2>Record New Payment</h2>
                    <p>Choose an order and enter the payment details.</p>
                  </div>
                  <button className="secondary-button" type="button" onClick={() => setShowPaymentForm(false)}>Cancel</button>
                </div>

                <form className="order-form" onSubmit={createPayment}>
                  <div className="order-form-grid">
                    <label className="order-form-field">
                      Laundry Order
                      <select required value={paymentForm.order_id} onChange={event => {
                        const order = orders.find(item => String(item.id) === event.target.value)
                        setPaymentForm({
                          ...paymentForm,
                          order_id: event.target.value,
                          amount: order ? String(getOrderPaymentSummary(order).balance) : ''
                        })
                      }}>
                        <option value="">Select Order</option>
                        {orders.map(order => (
                          <option key={order.id} value={order.id}>
                            #{order.id} - {order.customer_name} - {money(order.total_amount)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="order-form-field">
                      Payment Amount
                      <input required type="number" min="0.01" step="0.01" value={paymentForm.amount} onChange={event => setPaymentForm({ ...paymentForm, amount: event.target.value })} />
                    </label>

                    <label className="order-form-field">
                      Payment Method
                      <select value={paymentForm.payment_method} onChange={event => setPaymentForm({ ...paymentForm, payment_method: event.target.value })}>
                        {PAYMENT_METHODS.map(method => <option key={method}>{method}</option>)}
                      </select>
                    </label>
                  </div>

                  <div className="order-form-actions">
                    <button type="button" className="secondary-button" onClick={() => setShowPaymentForm(false)}>Cancel</button>
                    <button type="submit" className="primary-button" disabled={!orders.length}>Save Payment</button>
                  </div>
                </form>
              </div>
            )}

            <div className="panel payment-history-panel">
              <div className="panel-heading">
                <div>
                  <h3>All Transactions</h3>
                  <p>{filteredPayments.length} payment records found</p>
                </div>
                <button className="text-button" onClick={loadPayments}>Refresh ↻</button>
              </div>

              <div className="orders-search-row payment-search-row">
                <div className="search-box">
                  <span>⌕</span>
                  <input
                    type="search"
                    placeholder="Search payments by ID, order, customer, method..."
                    value={paymentSearch}
                    onChange={event => setPaymentSearch(event.target.value)}
                  />
                </div>
                {paymentSearch && (
                  <button
                    className="secondary-button"
                    onClick={() => setPaymentSearch('')}
                  >
                    Clear
                  </button>
                )}
              </div>

              <PaymentTable payments={filteredPayments} onDelete={deletePayment} />
            </div>
          </section>
        )}

        {page === 'User Management' && isAdmin && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <span className="eyebrow">ACCOUNT ADMINISTRATION</span>
                <h2>User Management</h2>
                <p>Create and manage administrator and staff accounts.</p>
              </div>
              <button className="primary-button" onClick={() => openUserForm(null)}>+ Add User</button>
            </div>

            {showUserForm && (
              <div className="panel order-form-panel">
                <div className="order-form-heading">
                  <div>
                    <span className="eyebrow">ACCOUNT DETAILS</span>
                    <h2>{editingUser ? 'Edit User' : 'Create User Account'}</h2>
                    <p>Enter the account information below.</p>
                  </div>
                  <button className="secondary-button" type="button" onClick={() => setShowUserForm(false)}>Cancel</button>
                </div>

                <form className="order-form" onSubmit={saveUser}>
                  <div className="order-form-grid">
                    <label className="order-form-field">
                      Full Name
                      <input required value={userForm.name} onChange={event => setUserForm({ ...userForm, name: event.target.value })} placeholder="Enter full name" />
                    </label>
                    <label className="order-form-field">
                      Email Address
                      <input required type="email" value={userForm.email} onChange={event => setUserForm({ ...userForm, email: event.target.value })} placeholder="Enter email address" />
                    </label>
                    <label className="order-form-field">
                      Password {editingUser ? '(Leave blank to keep current password)' : ''}
                      <input type="password" minLength="8" required={!editingUser} value={userForm.password} onChange={event => setUserForm({ ...userForm, password: event.target.value })} placeholder="Minimum 8 characters" />
                    </label>
                    <label className="order-form-field">
                      Role
                      <select value={userForm.role} onChange={event => setUserForm({ ...userForm, role: event.target.value })}>
                        <option>Staff</option>
                        <option>Admin</option>
                      </select>
                    </label>
                    {editingUser && (
                      <label className="order-form-field">
                        Account Status
                        <select value={userForm.status} onChange={event => setUserForm({ ...userForm, status: event.target.value })}>
                          <option>Active</option>
                          <option>Inactive</option>
                        </select>
                      </label>
                    )}
                  </div>
                  <div className="order-form-actions">
                    <button type="button" className="secondary-button" onClick={() => setShowUserForm(false)}>Cancel</button>
                    <button type="submit" className="primary-button">{editingUser ? 'Save Changes' : 'Create Account'}</button>
                  </div>
                </form>
              </div>
            )}

            <div className="stats-grid">
              <StatCard icon="♧" label="Total Accounts" value={users.length} note="Registered users" />
              <StatCard icon="✓" label="Active Accounts" value={users.filter(user => user.status === 'Active').length} note="Currently active" />
              <StatCard icon="♙" label="Staff Accounts" value={users.filter(user => user.role === 'Staff').length} note="Staff members" />
              <StatCard icon="☆" label="Administrators" value={users.filter(user => user.role === 'Admin').length} note="Admin accounts" />
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Registered Users</h3>
                  <p>{users.length} user accounts</p>
                </div>
                <button className="text-button" onClick={loadUsers}>Refresh ↻</button>
              </div>
              <UserTable users={users} onEdit={openUserForm} onDelete={deleteUser} />
            </div>
          </section>
        )}

        {page === 'Settings' && isAdmin && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <span className="eyebrow">SYSTEM CONFIGURATION</span>
                <h2>Laundry Services</h2>
                <p>Manage the services offered by your laundry business and their prices.</p>
              </div>
              <button className="primary-button" onClick={() => openServiceForm(null)}>+ Add Service</button>
            </div>

            {showServiceForm && (
              <div className="panel order-form-panel">
                <div className="order-form-heading">
                  <div>
                    <span className="eyebrow">SERVICE CONFIGURATION</span>
                    <h2>{editingService ? 'Edit Laundry Service' : 'Add Laundry Service'}</h2>
                    <p>Set the service name, description, and price per kilogram.</p>
                  </div>
                  <button className="secondary-button" type="button" onClick={() => setShowServiceForm(false)}>Cancel</button>
                </div>

                <form className="order-form" onSubmit={saveService}>
                  <div className="order-form-grid">
                    <label className="order-form-field">
                      Service Name
                      <input required value={serviceForm.name} onChange={event => setServiceForm({ ...serviceForm, name: event.target.value })} placeholder="Enter service name" />
                    </label>
                    <label className="order-form-field">
                      Price Per Kilogram
                      <input required type="number" min="0.01" step="0.01" value={serviceForm.price_per_kg} onChange={event => setServiceForm({ ...serviceForm, price_per_kg: event.target.value })} placeholder="Enter price" />
                    </label>
                    <label className="order-form-field" style={{ gridColumn: '1 / -1' }}>
                      Description
                      <textarea rows="3" value={serviceForm.description} onChange={event => setServiceForm({ ...serviceForm, description: event.target.value })} placeholder="Describe this laundry service" />
                    </label>
                  </div>
                  <div className="order-form-actions">
                    <button type="button" className="secondary-button" onClick={() => setShowServiceForm(false)}>Cancel</button>
                    <button type="submit" className="primary-button">{editingService ? 'Save Changes' : 'Create Service'}</button>
                  </div>
                </form>
              </div>
            )}

            <div className="stats-grid">
              <StatCard icon="▤" label="Available Services" value={services.length} note="Configured laundry services" />
              <StatCard icon="₱" label="Lowest Price" value={services.length ? money(Math.min(...services.map(service => Number(service.price_per_kg)))) : money(0)} note="Price per kilogram" />
              <StatCard icon="☆" label="Highest Price" value={services.length ? money(Math.max(...services.map(service => Number(service.price_per_kg)))) : money(0)} note="Price per kilogram" />
              <StatCard icon="◈" label="Service Catalog" value="Active" note="Laundry service configuration" />
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Service Catalog</h3>
                  <p>{services.length} laundry services available</p>
                </div>
                <button className="text-button" onClick={loadServices}>Refresh ↻</button>
              </div>
              <ServiceTable services={services} onEdit={openServiceForm} onDelete={deleteService} />
            </div>
          </section>
        )}
      </main>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">CUSTOMER INFORMATION</span>
                <h2>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</h2>
                <p>Enter the customer's details below.</p>
              </div>
              <button className="close-button" onClick={() => setModalOpen(false)}>×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Full Name *
                <input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Enter customer name" />
              </label>
              <label>
                Phone Number *
                <input required value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} placeholder="Enter phone number" />
              </label>
              <label>
                Email Address
                <input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} placeholder="Enter email address" />
              </label>
              <label>
                Address
                <textarea rows="3" value={form.address} onChange={event => setForm({ ...form, address: event.target.value })} placeholder="Enter customer address" />
              </label>
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="primary-button">{editingCustomer ? 'Save Changes' : 'Create Customer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function PaymentMethodIcon({ type }) {
  if (type === 'cash') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="6" width="19" height="13" rx="2" />
        <path d="M2.5 10h19" />
        <circle cx="12" cy="14" r="2.5" />
        <path d="M6 14h.01M18 14h.01" />
      </svg>
    )
  }

  if (type === 'gcash') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <path d="M9 6h6M10 18h4M12 9v5M9.5 11.5h5" />
      </svg>
    )
  }

  if (type === 'maya') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M3 9h18M7 14h3M14 14h3M8 2l4 3 4-3" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9h18L12 3 3 9Z" />
      <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M2 18h20" />
    </svg>
  )
}

function StatCard({ icon = '◈', label, value, note }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon">{icon}</div>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  )
}

function CustomerTable({ customers, loading, onEdit, onDelete }) {
  if (loading) return <div className="empty-state">Loading customers...</div>
  if (!customers.length) return <div className="empty-state">No customers found.</div>

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>CUSTOMER</th>
            <th>PHONE NUMBER</th>
            <th>EMAIL ADDRESS</th>
            <th>ADDRESS</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {customers.map(customer => (
            <tr key={customer.id}>
              <td>
                <div className="customer-cell">
                  <div className="customer-avatar">{(customer.name || '?').charAt(0).toUpperCase()}</div>
                  <strong>{customer.name}</strong>
                </div>
              </td>
              <td>{customer.phone}</td>
              <td>{customer.email || '—'}</td>
              <td>{customer.address || '—'}</td>
              <td>
                <div className="actions">
                  <button className="edit-button" onClick={() => onEdit(customer)}>Edit</button>
                  <button className="delete-button" onClick={() => onDelete(customer)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function OrderTable({ orders, loading, onStatusChange, onPrint }) {
  const [statusDrafts, setStatusDrafts] = useState({})

  if (loading) return <div className="empty-state">Loading orders...</div>

  if (!orders.length) {
    return <div className="empty-state">No laundry orders found. Create your first order.</div>
  }

  return (
    <div className="table-wrapper orders-table-wrapper">
      <table className="orders-table">
        <thead>
          <tr>
            <th>ORDER ID</th>
            <th>CUSTOMER</th>
            <th>PHONE</th>
            <th>SERVICE</th>
            <th>WEIGHT</th>
            <th>TOTAL</th>
            <th>STATUS</th>
            <th>DATE</th>
            <th>RECEIPT</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(order => {
            const selectedStatus = statusDrafts[order.id] ?? order.status

            return (
              <tr key={order.id}>
                <td><strong>#{order.id}</strong></td>
                <td><strong className="order-customer">{order.customer_name}</strong></td>
                <td>{order.customer_phone || order.phone || '—'}</td>
                <td>{order.service_name || '—'}</td>
                <td>{Number(order.weight || 0).toFixed(2)} kg</td>
                <td><strong>{money(order.total_amount)}</strong></td>
                <td>
                  <div className="order-status-control">
                    <select
                      className={`status-select status-${String(selectedStatus || '').toLowerCase().replaceAll(' ', '-')}`}
                      value={selectedStatus}
                      onChange={event =>
                        setStatusDrafts(current => ({
                          ...current,
                          [order.id]: event.target.value
                        }))
                      }
                    >
                      {ORDER_STATUSES.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="small-button receipt-action"
                      disabled={selectedStatus === order.status}
                      onClick={async () => {
                        await onStatusChange(order.id, selectedStatus)
                        setStatusDrafts(current => {
                          const next = { ...current }
                          delete next[order.id]
                          return next
                        })
                      }}
                    >
                      Update
                    </button>
                  </div>
                </td>
                <td>{formatDate(order.order_date)}</td>
                <td>
                  <button
                    type="button"
                    className="small-button receipt-action"
                    onClick={() => onPrint(order)}
                  >
                    Print Receipt
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ReportTable({ reports }) {
  if (!reports.length) return <div className="empty-state">No report records found for the selected filters.</div>

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>ORDER ID</th>
            <th>CUSTOMER</th>
            <th>SERVICE</th>
            <th>WEIGHT</th>
            <th>TOTAL AMOUNT</th>
            <th>STATUS</th>
            <th>ORDER DATE</th>
          </tr>
        </thead>
        <tbody>
          {reports.map(order => (
            <tr key={order.id}>
              <td>#{order.id}</td>
              <td>{order.customer_name}</td>
              <td>{order.service_name}</td>
              <td>{Number(order.weight || 0).toFixed(2)} kg</td>
              <td>{money(order.total_amount)}</td>
              <td>{order.status}</td>
              <td>{formatDate(order.order_date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PaymentTable({ payments, onDelete }) {
  if (!payments.length) return <div className="empty-state">No payment records found.</div>

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>PAYMENT ID</th>
            <th>ORDER</th>
            <th>CUSTOMER</th>
            <th>AMOUNT</th>
            <th>METHOD</th>
            <th>STATUS</th>
            <th>DATE</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {payments.map(payment => (
            <tr key={payment.id}>
              <td>#{payment.id}</td>
              <td>#{payment.order_id ?? payment.laundry_order_id}</td>
              <td>{payment.customer_name || '—'}</td>
              <td>{money(payment.amount)}</td>
              <td>{payment.payment_method}</td>
              <td>{payment.payment_status || 'Paid'}</td>
              <td>{formatDate(payment.payment_date || payment.paid_at)}</td>
              <td><button className="delete-button" onClick={() => onDelete(payment)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function UserTable({ users, onEdit, onDelete }) {
  if (!users.length) return <div className="empty-state">No user accounts found.</div>

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>USER</th>
            <th>EMAIL</th>
            <th>ROLE</th>
            <th>STATUS</th>
            <th>DATE CREATED</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {users.map(user => (
            <tr key={user.id}>
              <td>
                <div className="customer-cell">
                  <div className="customer-avatar">{(user.name || '?').charAt(0).toUpperCase()}</div>
                  <strong>{user.name}</strong>
                </div>
              </td>
              <td>{user.email}</td>
              <td>{user.role}</td>
              <td>{user.status}</td>
              <td>{formatDate(user.created_at)}</td>
              <td>
                <div className="actions">
                  <button className="edit-button" onClick={() => onEdit(user)}>Edit</button>
                  <button className="delete-button" onClick={() => onDelete(user)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ServiceTable({ services, onEdit, onDelete }) {
  if (!services.length) return <div className="empty-state">No laundry services found.</div>

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>SERVICE</th>
            <th>DESCRIPTION</th>
            <th>PRICE PER KG</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {services.map(service => (
            <tr key={service.id}>
              <td><strong>{service.name}</strong></td>
              <td>{service.description || '—'}</td>
              <td>{money(service.price_per_kg)}</td>
              <td>
                <div className="actions">
                  <button className="edit-button" onClick={() => onEdit(service)}>Edit</button>
                  <button className="delete-button" onClick={() => onDelete(service)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App
