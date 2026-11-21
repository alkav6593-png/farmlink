import { useEffect, useState } from 'react';
import DashboardHeader from '../components/DashboardHeader';
import { api, num } from '../api';

const categories = ['All', 'Grains', 'Pulses & Oilseeds', 'Vegetables'];

function BuyerDashboard() {
  const [tab, setTab] = useState('browse'); // browse, orders or profile
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [availableCrops, setAvailableCrops] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderError, setOrderError] = useState('');
  const [orderCrop, setOrderCrop] = useState(null); // crop being ordered, or null
  const [orderQty, setOrderQty] = useState('');
  const [message, setMessage] = useState('');

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('farmlinkUser'));
  } catch {
    user = null;
  }

  // Load crops for sale and my orders from the backend
  const loadCrops = async () => {
    const rows = await api('/listings');
    setAvailableCrops(
      rows.map((r) => ({
        id: r.listing_id,
        name: r.crop_name,
        category: r.category,
        qty: r.quantity_kg,
        price: num(r.price_per_kg),
        farmer: r.farmer_name,
        location: r.location || '-',
      }))
    );
  };
  const loadOrders = async () => {
    const rows = await api('/orders/mine');
    setOrders(
      rows.map((r) => ({
        id: r.order_id,
        crop: r.crop_name,
        farmer: r.farmer_name,
        qty: r.quantity_kg,
        price: num(r.price_per_kg),
        status: r.order_status,
      }))
    );
  };

  useEffect(() => {
    loadCrops().catch((e) => setMessage(e.message));
    loadOrders().catch((e) => setMessage(e.message));
  }, []);

  const visibleCrops = availableCrops.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      c.name.toLowerCase().includes(search.toLowerCase())
  );

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  const goTo = (name) => {
    setTab(name);
    setMessage('');
  };

  const openOrder = (crop) => {
    setOrderCrop(crop);
    setOrderQty('');
    setOrderError('');
  };

  const confirmOrder = async (e) => {
    e.preventDefault();
    const qty = Number(orderQty);

    try {
      await api('/orders', { method: 'POST', body: { listing_id: orderCrop.id, quantity_kg: qty } });
      await Promise.all([loadOrders(), loadCrops()]);
      setMessage(`Order placed for ${qty} kg of ${orderCrop.name}. Waiting for the farmer to respond.`);
      setOrderCrop(null);
      setTab('orders');
    } catch (err) {
      setOrderError(err.message); // shown inside the popup
    }
  };

  const cancelOrder = async (id) => {
    if (window.confirm('Cancel this order?')) {
      try {
        await api(`/orders/${id}/cancel`, { method: 'PATCH' });
        await loadOrders();
        setMessage('Order cancelled.');
      } catch (err) {
        setMessage(err.message);
      }
    }
  };

  const menu = [
    ['browse', 'Browse Crops'],
    ['orders', 'My Orders'],
    ['profile', 'Profile'],
  ];

  const orderTotal = orderCrop ? Number(orderQty || 0) * orderCrop.price : 0;

  return (
    <div>
      <DashboardHeader />

      <div className="dash-layout">
        {/* Sidebar */}
        <aside className="dash-sidebar">
          {menu.map(([key, label]) => (
            <button
              key={key}
              className={tab === key ? 'side-link active' : 'side-link'}
              onClick={() => goTo(key)}
            >
              {label}
              {key === 'orders' && pendingCount > 0 && (
                <span className="badge">{pendingCount}</span>
              )}
            </button>
          ))}
        </aside>

        {/* Main area */}
        <main className="dash-content">
          {message && <div className="notice">{message}</div>}

          {/* Browse Crops */}
          {tab === 'browse' && (
            <>
              <h2>Browse Crops</h2>
              <p className="dash-sub">Search listings from farmers and place an order.</p>

              <div className="filters">
                <div className="filter-buttons">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      className={category === cat ? 'filter-btn active' : 'filter-btn'}
                      onClick={() => setCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  className="search-box"
                  placeholder="Search crops"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="crop-grid">
                {visibleCrops.map((crop) => (
                  <div className="card" key={crop.id}>
                    <span className="crop-tag">{crop.category}</span>
                    <h3>{crop.name}</h3>
                    <p className="crop-price">
                      ₹{crop.price.toFixed(2)} <small>per kg</small>
                    </p>
                    <p className="crop-meta">Available: {crop.qty.toLocaleString('en-IN')} kg</p>
                    <p className="crop-meta">Farmer: {crop.farmer}, {crop.location}</p>
                    <button className="btn-solid" onClick={() => openOrder(crop)}>
                      Place Order
                    </button>
                  </div>
                ))}
              </div>

              {visibleCrops.length === 0 && (
                <p className="empty">No crops found. Try another search or category.</p>
              )}
            </>
          )}

          {/* My Orders */}
          {tab === 'orders' && (
            <>
              <h2>My Orders</h2>
              <p className="dash-sub">Track the orders you have placed.</p>

              {orders.length === 0 ? (
                <p className="empty">You have not placed any orders yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Crop</th>
                        <th>Farmer</th>
                        <th>Quantity (kg)</th>
                        <th>Price (₹/kg)</th>
                        <th>Total (₹)</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td>#{String(o.id).slice(-4)}</td>
                          <td>{o.crop}</td>
                          <td>{o.farmer}</td>
                          <td>{o.qty.toLocaleString('en-IN')}</td>
                          <td>{o.price.toFixed(2)}</td>
                          <td>{(o.qty * o.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                          <td><span className={`status ${o.status}`}>{o.status}</span></td>
                          <td>
                            {o.status === 'pending' ? (
                              <button className="small-btn danger" onClick={() => cancelOrder(o.id)}>
                                Cancel
                              </button>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* Profile */}
          {tab === 'profile' && (
            <>
              <h2>Profile</h2>
              <p className="dash-sub">Your account details.</p>

              <div className="card profile-box">
                <dl>
                  <dt>Name</dt>
                  <dd>{user ? user.name : '-'}</dd>
                  <dt>Email</dt>
                  <dd>{user ? user.email : '-'}</dd>
                  <dt>Role</dt>
                  <dd>{user ? user.role : '-'}</dd>
                </dl>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Place Order popup */}
      {orderCrop && (
        <div className="modal-overlay" onClick={() => setOrderCrop(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setOrderCrop(null)}>×</button>

            <h2>Place Order</h2>
            <p className="modal-sub">
              {orderCrop.name} from {orderCrop.farmer}, {orderCrop.location}
            </p>

            <form onSubmit={confirmOrder}>
              <input
                type="number"
                min="1"
                max={orderCrop.qty}
                placeholder={`Quantity in kg (max ${orderCrop.qty})`}
                value={orderQty}
                onChange={(e) => setOrderQty(e.target.value)}
                required
              />

              <p className="order-total">
                Price: ₹{orderCrop.price.toFixed(2)} per kg<br />
                Total: <strong>₹{orderTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong>
              </p>

              {orderError && <p style={{ color: '#b3392b', fontSize: 14, margin: '4px 0' }}>{orderError}</p>}

              <div className="modal-actions">
                <button type="submit" className="btn-solid">Confirm Order</button>
                <button type="button" className="small-btn" onClick={() => setOrderCrop(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default BuyerDashboard;
