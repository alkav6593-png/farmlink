import { useEffect, useState } from 'react';
import DashboardHeader from '../components/DashboardHeader';
import { api, num } from '../api';
import { useLang } from '../i18n/LanguageContext';

const categories = ['All', 'Grains', 'Pulses & Oilseeds', 'Vegetables'];

function BuyerDashboard() {
  const { t, tCrop, tCat, tStatus, tRole } = useLang();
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
      (c.name.toLowerCase().includes(search.toLowerCase()) ||
        tCrop(c.name).toLowerCase().includes(search.toLowerCase()))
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
      setMessage(t('b.placed', { qty, crop: tCrop(orderCrop.name) }));
      setOrderCrop(null);
      setTab('orders');
    } catch (err) {
      setOrderError(err.message); // shown inside the popup
    }
  };

  const cancelOrder = async (id) => {
    if (window.confirm(t('b.cancelAsk'))) {
      try {
        await api(`/orders/${id}/cancel`, { method: 'PATCH' });
        await loadOrders();
        setMessage(t('b.cancelled'));
      } catch (err) {
        setMessage(err.message);
      }
    }
  };

  const menu = [
    ['browse', t('b.browse')],
    ['orders', t('b.myOrders')],
    ['profile', t('d.profile')],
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
              <h2>{t('b.browse')}</h2>
              <p className="dash-sub">{t('b.browseSub')}</p>

              <div className="filters">
                <div className="filter-buttons">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      className={category === cat ? 'filter-btn active' : 'filter-btn'}
                      onClick={() => setCategory(cat)}
                    >
                      {tCat(cat)}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  className="search-box"
                  placeholder={t('mk.search')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="crop-grid">
                {visibleCrops.map((crop) => (
                  <div className="card" key={crop.id}>
                    <span className="crop-tag">{tCat(crop.category)}</span>
                    <h3>{tCrop(crop.name)}</h3>
                    <p className="crop-price">
                      ₹{crop.price.toFixed(2)} <small>{t('mk.perKg')}</small>
                    </p>
                    <p className="crop-meta">{t('mk.available', { n: crop.qty.toLocaleString('en-IN') })}</p>
                    <p className="crop-meta">{t('mk.farmer', { name: crop.farmer, place: crop.location })}</p>
                    <button className="btn-solid" onClick={() => openOrder(crop)}>
                      {t('mk.order')}
                    </button>
                  </div>
                ))}
              </div>

              {visibleCrops.length === 0 && (
                <p className="empty">{t('mk.none')}</p>
              )}
            </>
          )}

          {/* My Orders */}
          {tab === 'orders' && (
            <>
              <h2>{t('b.myOrders')}</h2>
              <p className="dash-sub">{t('b.trackSub')}</p>

              {orders.length === 0 ? (
                <p className="empty">{t('b.noOrders')}</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>{t('d.order')}</th>
                        <th>{t('d.crop')}</th>
                        <th>{t('b.farmer')}</th>
                        <th>{t('d.quantity')}</th>
                        <th>{t('b.pricekg')}</th>
                        <th>{t('b.totalRs')}</th>
                        <th>{t('d.status')}</th>
                        <th>{t('d.action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td>#{String(o.id).slice(-4)}</td>
                          <td>{tCrop(o.crop)}</td>
                          <td>{o.farmer}</td>
                          <td>{o.qty.toLocaleString('en-IN')}</td>
                          <td>{o.price.toFixed(2)}</td>
                          <td>{(o.qty * o.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                          <td><span className={`status ${o.status}`}>{tStatus(o.status)}</span></td>
                          <td>
                            {o.status === 'pending' ? (
                              <button className="small-btn danger" onClick={() => cancelOrder(o.id)}>
                                {t('b.cancelBtn')}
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
              <h2>{t('d.profile')}</h2>
              <p className="dash-sub">{t('d.profileSub')}</p>

              <div className="card profile-box">
                <dl>
                  <dt>{t('d.name')}</dt>
                  <dd>{user ? user.name : '-'}</dd>
                  <dt>{t('d.email')}</dt>
                  <dd>{user ? user.email : '-'}</dd>
                  <dt>{t('d.role')}</dt>
                  <dd>{user ? tRole(user.role) : '-'}</dd>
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

            <h2>{t('b.title')}</h2>
            <p className="modal-sub">
              {t('b.from', { crop: tCrop(orderCrop.name), farmer: orderCrop.farmer, loc: orderCrop.location })}
            </p>

            <form onSubmit={confirmOrder}>
              <input
                type="number"
                min="1"
                max={orderCrop.qty}
                placeholder={t('b.qtyPh', { max: orderCrop.qty })}
                value={orderQty}
                onChange={(e) => setOrderQty(e.target.value)}
                required
              />

              <p className="order-total">
                {t('b.priceLine', { p: orderCrop.price.toFixed(2) })}<br />
                {t('b.total')}: <strong>₹{orderTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong>
              </p>

              {orderError && <p style={{ color: '#b3392b', fontSize: 14, margin: '4px 0' }}>{orderError}</p>}

              <div className="modal-actions">
                <button type="submit" className="btn-solid">{t('b.confirm')}</button>
                <button type="button" className="small-btn" onClick={() => setOrderCrop(null)}>
                  {t('d.cancel')}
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
