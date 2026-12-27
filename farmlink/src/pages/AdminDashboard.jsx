
import { useEffect, useState } from 'react';
import DashboardHeader from '../components/DashboardHeader';
import { api, num, showDate } from '../api';
import { useLang } from '../i18n/LanguageContext';

function AdminDashboard() {
  const { t, tCrop, tStatus, tRole } = useLang();
  const [tab, setTab] = useState('users'); // users, listings or messages
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [messages, setMessages] = useState([]);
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
  const loadMessages = async () => {
    setMessages(await api('/admin/messages'));
  };

  useEffect(() => {
    [loadUsers, loadListings, loadMessages].forEach((load) =>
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
    if (window.confirm(t('a.removeAsk'))) {
      try {
        await api(`/admin/listings/${id}/remove`, { method: 'PATCH' });
        await loadListings();
        setMessage(t('a.removed'));
      } catch (err) {
        setMessage(err.message);
      }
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
    ['users', t('a.users')],
    ['listings', t('a.listings')],
    ['messages', t('a.messages')],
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
              <h2>{t('a.users')}</h2>
              <p className="dash-sub">{t('a.usersSub')}</p>

              <div className="table-wrap">
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>{t('d.name')}</th>
                      <th>{t('d.email')}</th>
                      <th>{t('d.role')}</th>
                      <th>{t('d.status')}</th>
                      <th>{t('d.action')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>{tRole(u.role)}</td>
                        <td>
                          <span className={u.blocked ? 'status rejected' : 'status available'}>
                            {u.blocked ? tStatus('blocked') : tStatus('active')}
                          </span>
                        </td>
                        <td>
                          <button
                            className={u.blocked ? 'small-btn primary' : 'small-btn danger'}
                            onClick={() => toggleBlock(u.id)}
                          >
                            {u.blocked ? t('a.unblock') : t('a.block')}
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
              <h2>{t('a.listings')}</h2>
              <p className="dash-sub">{t('a.listSub')}</p>

              <div className="table-wrap">
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>{t('d.crop')}</th>
                      <th>{t('a.farmer')}</th>
                      <th>{t('d.quantity')}</th>
                      <th>{t('d.price')}</th>
                      <th>{t('d.status')}</th>
                      <th>{t('d.action')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listings.map((l) => (
                      <tr key={l.id}>
                        <td>{tCrop(l.crop)}</td>
                        <td>{l.farmer}</td>
                        <td>{l.qty.toLocaleString('en-IN')}</td>
                        <td>{l.price.toFixed(2)}</td>
                        <td>
                          <span className={l.removed ? 'status rejected' : 'status available'}>
                            {l.removed ? tStatus('removed') : tStatus(l.status)}
                          </span>
                        </td>
                        <td>
                          {l.removed ? (
                            '-'
                          ) : (
                            <button className="small-btn danger" onClick={() => removeListing(l.id)}>
                              {t('a.remove')}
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

          {/* Messages from the contact form */}
          {tab === 'messages' && (
            <>
              <h2>{t('a.messages')}</h2>
              <p className="dash-sub">{t('a.msgSub')}</p>

              {messages.length === 0 ? (
                <p className="empty">{t('a.noMsg')}</p>
              ) : (
                <div className="table-wrap">
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>{t('d.name')}</th>
                        <th>{t('d.email')}</th>
                        <th>{t('a.message')}</th>
                        <th>{t('a.date')}</th>
                        <th>{t('d.action')}</th>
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
                                {t('a.markRead')}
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
