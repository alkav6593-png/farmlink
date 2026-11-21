import { useEffect, useState } from 'react';
import DashboardHeader from '../components/DashboardHeader';
import { api, num } from '../api';

const categoryOptions = ['Grains', 'Pulses & Oilseeds', 'Vegetables'];

const emptyForm = { name: '', category: 'Grains', qty: '', price: '', location: '' };

function FarmerDashboard() {
  const [tab, setTab] = useState('crops'); // crops, add, orders or profile
  const [crops, setCrops] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('farmlinkUser'));
  } catch {
    user = null;
  }

  // Load my crops and the orders on them from the backend
  const loadCrops = async () => {
    const rows = await api('/farmer/listings');
    setCrops(
      rows.map((r) => ({
        id: r.listing_id,
        name: r.crop_name,
        category: r.category,
        qty: r.quantity_kg,
        price: num(r.price_per_kg),
        location: r.location || '-',
        status: r.status,
      }))
    );
  };
  const loadOrders = async () => {
    const rows = await api('/farmer/orders');
    setOrders(
      rows.map((r) => ({
        id: r.order_id,
        buyer: r.buyer_name,
        crop: r.crop_name,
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

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const availableKg = crops
    .filter((c) => c.status === 'available')
    .reduce((sum, c) => sum + c.qty, 0);

  // Sidebar click: switch tab and clear any edit in progress
  const goTo = (name) => {
    setTab(name);
    setMessage('');
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = {
      crop_name: form.name,
      category: form.category,
      quantity_kg: Number(form.qty),
      price_per_kg: Number(form.price),
      location: form.location,
    };

    try {
      if (editingId) {
        await api('/farmer/listings/' + editingId, { method: 'PUT', body });
        setMessage('Listing updated.');
      } else {
        await api('/farmer/listings', { method: 'POST', body });
        setMessage('Crop added to your listings.');
      }
      await loadCrops();
      setForm(emptyForm);
      setEditingId(null);
      setTab('crops');
    } catch (err) {
      setMessage(err.message); // stays on the form so nothing typed is lost
    }
  };

  const startEdit = (crop) => {
    setForm({
      name: crop.name,
      category: crop.category,
      qty: crop.qty,
      price: crop.price,
      location: crop.location,
    });
    setEditingId(crop.id);
    setMessage('');
    setTab('add');
  };

  const deleteCrop = async (id) => {
    if (window.confirm('Delete this listing?')) {
      try {
        await api('/farmer/listings/' + id, { method: 'DELETE' });
        await loadCrops();
        setMessage('Listing deleted.');
      } catch (err) {
        setMessage(err.message);
      }
    }
  };

  const updateOrder = async (id, status) => {
    try {
      await api('/farmer/orders/' + id, { method: 'PATCH', body: { status } });
      await Promise.all([loadOrders(), loadCrops()]); // accepting an order lowers the stock
      setMessage(`Order #${id} ${status}.`);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const menu = [
    ['crops', 'My Crops'],
    ['add', editingId ? 'Edit Crop' : 'Add Crop'],
    ['orders', 'Orders'],
    ['profile', 'Profile'],
  ];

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

          {/* My Crops */}
          {tab === 'crops' && (
            <>
              <h2>My Crops</h2>
              <p className="dash-sub">Your current crop listings.</p>

              <div className="stat-grid">
                <div className="card">
                  <div className="stat-number">{crops.length}</div>
                  <div className="stat-label">Total listings</div>
                </div>
                <div className="card">
                  <div className="stat-number">{availableKg.toLocaleString('en-IN')} kg</div>
                  <div className="stat-label">Available quantity</div>
                </div>
                <div className="card">
                  <div className="stat-number">{pendingCount}</div>
                  <div className="stat-label">Pending orders</div>
                </div>
              </div>

              {crops.length === 0 ? (
                <p className="empty">No listings yet. Use Add Crop to create one.</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Crop</th>
                        <th>Category</th>
                        <th>Quantity (kg)</th>
                        <th>Price (₹/kg)</th>
                        <th>Location</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {crops.map((c) => (
                        <tr key={c.id}>
                          <td>{c.name}</td>
                          <td>{c.category}</td>
                          <td>{c.qty.toLocaleString('en-IN')}</td>
                          <td>{c.price.toFixed(2)}</td>
                          <td>{c.location}</td>
                          <td><span className={`status ${c.status}`}>{c.status}</span></td>
                          <td>
                            <div className="row-actions">
                              <button className="small-btn" onClick={() => startEdit(c)}>Edit</button>
                              <button className="small-btn danger" onClick={() => deleteCrop(c.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* Add / Edit Crop */}
          {tab === 'add' && (
            <>
              <h2>{editingId ? 'Edit Crop' : 'Add Crop'}</h2>
              <p className="dash-sub">
                {editingId ? 'Change the details and save.' : 'Create a new crop listing for buyers.'}
              </p>

              <form className="dash-form" onSubmit={handleSubmit}>
                <label>
                  Crop name
                  <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Wheat" required />
                </label>

                <label>
                  Category
                  <select name="category" value={form.category} onChange={handleChange}>
                    {categoryOptions.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>

                <div className="form-row">
                  <label>
                    Quantity (kg)
                    <input name="qty" type="number" min="1" value={form.qty} onChange={handleChange} required />
                  </label>
                  <label>
                    Expected price (₹ per kg)
                    <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={handleChange} required />
                  </label>
                </div>

                <label>
                  Location
                  <input name="location" value={form.location} onChange={handleChange} placeholder="Village or town" required />
                </label>

                <div className="form-actions">
                  <button type="submit" className="btn-solid">
                    {editingId ? 'Save Changes' : 'Add Listing'}
                  </button>
                  <button type="button" className="small-btn" onClick={() => goTo('crops')}>
                    Cancel
                  </button>
                </div>
              </form>
            </>
          )}

          {/* Orders */}
          {tab === 'orders' && (
            <>
              <h2>Orders</h2>
              <p className="dash-sub">Orders placed by buyers on your crops.</p>

              {orders.length === 0 ? (
                <p className="empty">No orders yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Buyer</th>
                        <th>Crop</th>
                        <th>Quantity (kg)</th>
                        <th>Amount (₹)</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td>#{o.id}</td>
                          <td>{o.buyer}</td>
                          <td>{o.crop}</td>
                          <td>{o.qty.toLocaleString('en-IN')}</td>
                          <td>{(o.qty * o.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                          <td><span className={`status ${o.status}`}>{o.status}</span></td>
                          <td>
                            {o.status === 'pending' ? (
                              <div className="row-actions">
                                <button className="small-btn primary" onClick={() => updateOrder(o.id, 'accepted')}>Accept</button>
                                <button className="small-btn danger" onClick={() => updateOrder(o.id, 'rejected')}>Reject</button>
                              </div>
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
    </div>
  );
}

export default FarmerDashboard;
