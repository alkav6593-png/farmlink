import { useEffect, useState } from 'react';
import DashboardHeader from '../components/DashboardHeader';
import { api, num } from '../api';
import { useLang } from '../i18n/LanguageContext';

const categoryOptions = ['Grains', 'Pulses & Oilseeds', 'Vegetables'];

const emptyForm = { name: '', category: 'Grains', qty: '', price: '', location: '' };

function FarmerDashboard() {
  const { t, tCrop, tCat, tStatus, tRole } = useLang();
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
        setMessage(t('d.updated'));
      } else {
        await api('/farmer/listings', { method: 'POST', body });
        setMessage(t('d.added'));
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
    if (window.confirm(t('d.delAsk'))) {
      try {
        await api('/farmer/listings/' + id, { method: 'DELETE' });
        await loadCrops();
        setMessage(t('d.deleted'));
      } catch (err) {
        setMessage(err.message);
      }
    }
  };

  const updateOrder = async (id, status) => {
    try {
      await api('/farmer/orders/' + id, { method: 'PATCH', body: { status } });
      await Promise.all([loadOrders(), loadCrops()]); // accepting an order lowers the stock
      setMessage(t('d.orderMsg', { id, status: tStatus(status) }));
    } catch (err) {
      setMessage(err.message);
    }
  };

  const menu = [
    ['crops', t('d.myCrops')],
    ['add', editingId ? t('d.editCrop') : t('d.addCrop')],
    ['orders', t('d.orders')],
    ['profile', t('d.profile')],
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
              <h2>{t('d.myCrops')}</h2>
              <p className="dash-sub">{t('d.cropsSub')}</p>

              <div className="stat-grid">
                <div className="card">
                  <div className="stat-number">{crops.length}</div>
                  <div className="stat-label">{t('d.total')}</div>
                </div>
                <div className="card">
                  <div className="stat-number">{availableKg.toLocaleString('en-IN')} kg</div>
                  <div className="stat-label">{t('d.qtyAvail')}</div>
                </div>
                <div className="card">
                  <div className="stat-number">{pendingCount}</div>
                  <div className="stat-label">{t('d.pending')}</div>
                </div>
              </div>

              {crops.length === 0 ? (
                <p className="empty">{t('d.noListings')}</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>{t('d.crop')}</th>
                        <th>{t('d.category')}</th>
                        <th>{t('d.quantity')}</th>
                        <th>{t('d.price')}</th>
                        <th>{t('d.location')}</th>
                        <th>{t('d.status')}</th>
                        <th>{t('d.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {crops.map((c) => (
                        <tr key={c.id}>
                          <td>{tCrop(c.name)}</td>
                          <td>{tCat(c.category)}</td>
                          <td>{c.qty.toLocaleString('en-IN')}</td>
                          <td>{c.price.toFixed(2)}</td>
                          <td>{c.location}</td>
                          <td><span className={`status ${c.status}`}>{tStatus(c.status)}</span></td>
                          <td>
                            <div className="row-actions">
                              <button className="small-btn" onClick={() => startEdit(c)}>{t('d.edit')}</button>
                              <button className="small-btn danger" onClick={() => deleteCrop(c.id)}>{t('d.delete')}</button>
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
              <h2>{editingId ? t('d.editCrop') : t('d.addCrop')}</h2>
              <p className="dash-sub">
                {editingId ? t('d.editSub') : t('d.addSub')}
              </p>

              <form className="dash-form" onSubmit={handleSubmit}>
                <label>
                  {t('d.cropName')}
                  <input name="name" value={form.name} onChange={handleChange} placeholder={t('d.eg')} required />
                </label>

                <label>
                  {t('d.category')}
                  <select name="category" value={form.category} onChange={handleChange}>
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>{tCat(c)}</option>
                    ))}
                  </select>
                </label>

                <div className="form-row">
                  <label>
                    {t('d.quantity')}
                    <input name="qty" type="number" min="1" value={form.qty} onChange={handleChange} required />
                  </label>
                  <label>
                    {t('d.expected')}
                    <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={handleChange} required />
                  </label>
                </div>

                <label>
                  {t('d.location')}
                  <input name="location" value={form.location} onChange={handleChange} placeholder={t('d.village')} required />
                </label>

                <div className="form-actions">
                  <button type="submit" className="btn-solid">
                    {editingId ? t('d.save') : t('d.addListing')}
                  </button>
                  <button type="button" className="small-btn" onClick={() => goTo('crops')}>
                    {t('d.cancel')}
                  </button>
                </div>
              </form>
            </>
          )}

          {/* Orders */}
          {tab === 'orders' && (
            <>
              <h2>{t('d.orders')}</h2>
              <p className="dash-sub">{t('d.ordersSub')}</p>

              {orders.length === 0 ? (
                <p className="empty">{t('d.noOrders')}</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>{t('d.order')}</th>
                        <th>{t('d.buyer')}</th>
                        <th>{t('d.crop')}</th>
                        <th>{t('d.quantity')}</th>
                        <th>{t('d.amount')}</th>
                        <th>{t('d.status')}</th>
                        <th>{t('d.action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td>#{o.id}</td>
                          <td>{o.buyer}</td>
                          <td>{tCrop(o.crop)}</td>
                          <td>{o.qty.toLocaleString('en-IN')}</td>
                          <td>{(o.qty * o.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                          <td><span className={`status ${o.status}`}>{tStatus(o.status)}</span></td>
                          <td>
                            {o.status === 'pending' ? (
                              <div className="row-actions">
                                <button className="small-btn primary" onClick={() => updateOrder(o.id, 'accepted')}>{t('d.accept')}</button>
                                <button className="small-btn danger" onClick={() => updateOrder(o.id, 'rejected')}>{t('d.reject')}</button>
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
    </div>
  );
}

export default FarmerDashboard;
