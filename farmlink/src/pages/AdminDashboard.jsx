import { useEffect, useState } from 'react';
import DashboardHeader from '../components/DashboardHeader';
import { api, num, showDate } from '../api';

function AdminDashboard() {
  const [tab, setTab] = useState('users'); // users, listings or prices
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [prices, setPrices] = useState([]);
  const [messages, setMessages] = useState([]);
  const [priceCrop, setPriceCrop] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [message, setMessage] = useState('');

  const goTo = (name) => {
    setTab(name);
    setMessage('');
  };

  // Load everything the administrator manages from the backend
  const loadUsers = async () => {
    const rows = await api('/admin/users');
    setUsers(rows.map((r) => ({ id: r.user_id, name: r.name, email: r.email, role: r.role, blocked: r.status === 'blocked' })));
  };
  const loadListings = async () => {
    const rows = await api('/admin/listings');
    setListings(
      rows.map((r) => ({
        id: r.listing_id,
        crop: r.crop_name,
        farmer: r.farmer_name,
        qty: r.quantity_kg,
        price: num(r.price_per_kg),
        removed: r.status === 'removed',
        status: r.status,
      }))
    );
  };
  const loadPrices = async () => {
    const rows = await api('/prices');
    const list = rows.map((r) => ({ crop: r.crop_name, price: num(r.price_per_kg), date: showDate(r.price_date) }));
    setPrices(list);
    setPriceCrop((current) => current || (list[0] ? list[0].crop : ''));
  };
  const loadMessages = async () => {
    setMessages(await api('/admin/messages'));
  };

  useEffect(() => {
    [loadUsers, loadListings, loadPrices, loadMessages].forEach((load) =>
      load().catch((e) => setMessage(e.message))
    );
  }, []);

  const toggleBlock = async (id) => {
    try {
      const result = await api(`/admin/users/${id}/block`, { method: 'PATCH' });
      setUsers(users.map((u) => (u.id === id ? { ...u, blocked: result.status === 'blocked' } : u)));
    } catch (err) {
      setMessage(err.message);
    }
  };

  const removeListing = async (id) => {
    if (window.confirm('Remove this listing from the marketplace?')) {
      try {
        await api(`/admin/listings/${id}/remove`, { method: 'PATCH' });
        await loadListings();
        setMessage('Listing removed.');
      } catch (err) {
        setMessage(err.message);
      }
    }
  };

  const updatePrice = async (e) => {
    e.preventDefault();
    try {
      await api('/admin/prices/' + encodeURIComponent(priceCrop), {
        method: 'PUT',
        body: { price_per_kg: Number(newPrice) },
      });
      await loadPrices();
      setMessage(`${priceCrop} price updated.`);
      setNewPrice('');
    } catch (err) {
      setMessage(err.message);
    }
  };

  const markRead = async (id) => {
    try {
      await api(`/admin/messages/${id}/read`, { method: 'PATCH' });
      await loadMessages();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const menu = [
    ['users', 'Users'],
    ['listings', 'Listings'],
    ['prices', 'Market Prices'],
    ['messages', 'Messages'],
  ];

  return (
    <div>
      <DashboardHeader />

      <div className="dash-layout">
        <aside className="dash-sidebar">
          {menu.map(([key, label]) => (
            <button
              key={key}
              className={tab === key ? 'side-link active' : 'side-link'}
              onClick={() => goTo(key)}
            >
              {label}
            </button>
          ))}
        </aside>

        <main className="dash-content">
          {message && <div className="notice">{message}</div>}

          {/* Users */}
          {tab === 'users' && (
            <>
              <h2>Users</h2>
              <p className="dash-sub">All registered farmers and buyers.</p>

              <div className="table-wrap">
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                        <td>
                          <span className={u.blocked ? 'status rejected' : 'status available'}>
                            {u.blocked ? 'blocked' : 'active'}
                          </span>
                        </td>
                        <td>
                          <button
                            className={u.blocked ? 'small-btn primary' : 'small-btn danger'}
                            onClick={() => toggleBlock(u.id)}
                          >
                            {u.blocked ? 'Unblock' : 'Block'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Listings */}
          {tab === 'listings' && (
            <>
              <h2>Listings</h2>
              <p className="dash-sub">Remove fake or incorrect crop listings.</p>

              <div className="table-wrap">
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>Crop</th>
                      <th>Farmer</th>
                      <th>Quantity (kg)</th>
                      <th>Price (₹/kg)</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listings.map((l) => (
                      <tr key={l.id}>
                        <td>{l.crop}</td>
                        <td>{l.farmer}</td>
                        <td>{l.qty.toLocaleString('en-IN')}</td>
                        <td>{l.price.toFixed(2)}</td>
                        <td>
                          <span className={l.removed ? 'status rejected' : 'status available'}>
                            {l.removed ? 'removed' : l.status}
                          </span>
                        </td>
                        <td>
                          {l.removed ? (
                            '-'
                          ) : (
                            <button className="small-btn danger" onClick={() => removeListing(l.id)}>
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Market Prices */}
          {tab === 'prices' && (
            <>
              <h2>Market Prices</h2>
              <p className="dash-sub">Update the prices shown to farmers and buyers.</p>

              <div className="table-wrap">
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>Crop</th>
                      <th>Price (₹/kg)</th>
                      <th>Last updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prices.map((p) => (
                      <tr key={p.crop}>
                        <td>{p.crop}</td>
                        <td>{p.price.toFixed(2)}</td>
                        <td>{p.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form className="dash-form" onSubmit={updatePrice} style={{ marginTop: 28 }}>
                <label>
                  Crop
                  <select value={priceCrop} onChange={(e) => setPriceCrop(e.target.value)}>
                    {prices.map((p) => (
                      <option key={p.crop}>{p.crop}</option>
                    ))}
                  </select>
                </label>

                <label>
                  New price (₹ per kg)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    required
                  />
                </label>

                <div className="form-actions">
                  <button type="submit" className="btn-solid">Update Price</button>
                </div>
              </form>
            </>
          )}

          {/* Messages from the contact form */}
          {tab === 'messages' && (
            <>
              <h2>Messages</h2>
              <p className="dash-sub">Messages sent from the contact form on the home page.</p>

              {messages.length === 0 ? (
                <p className="empty">No messages yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Message</th>
                        <th>Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((m) => (
                        <tr key={m.message_id} style={{ fontWeight: m.is_read ? 400 : 600 }}>
                          <td>{m.name}</td>
                          <td>{m.email}</td>
                          <td>{m.message}</td>
                          <td>{showDate(m.created_at)}</td>
                          <td>
                            {m.is_read ? (
                              '-'
                            ) : (
                              <button className="small-btn" onClick={() => markRead(m.message_id)}>
                                Mark read
                              </button>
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
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
