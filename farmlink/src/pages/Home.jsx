import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, num, showDate } from '../api';
import '../App.css';

const categories = ['All', 'Grains', 'Pulses & Oilseeds', 'Vegetables'];

function Home() {
  const navigate = useNavigate();

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null, 'login', 'register' or 'admin'
  const [sent, setSent] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginRole, setLoginRole] = useState('farmer'); // tab chosen in the Login popup
  const [crops, setCrops] = useState([]);
  const [prices, setPrices] = useState([]);
  const [authError, setAuthError] = useState('');
  const [contactError, setContactError] = useState('');
  const [busy, setBusy] = useState(false);

  // Load crops and market prices from the backend when the page opens
  useEffect(() => {
    api('/listings')
      .then((rows) =>
        setCrops(
          rows.map((r) => ({
            id: r.listing_id,
            name: r.crop_name,
            category: r.category,
            price: num(r.price_per_kg),
            qty: r.quantity_kg,
            farmer: r.farmer_name,
            place: r.location || '-',
          }))
        )
      )
      .catch(() => setCrops([]));
    api('/prices')
      .then(setPrices)
      .catch(() => setPrices([]));
  }, []);

  const visibleCrops = crops.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      c.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleContact = async (e) => {
    e.preventDefault(); // stops the page from reloading
    const form = e.target;
    const data = new FormData(form);
    setSent(false);
    setContactError('');
    try {
      await api('/contact', {
        method: 'POST',
        body: { name: data.get('name'), email: data.get('email'), message: data.get('message') },
      });
      setSent(true);
      form.reset();
    } catch (err) {
      setContactError(err.message);
    }
  };

  // Login and register: the server checks the database and returns the real role
  const handleAuth = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    setAuthError('');
    setBusy(true);

    try {
      let result;
      if (modal === 'login') {
        result = await api('/auth/login', {
          method: 'POST',
          body: { email: form.get('email'), password: form.get('password') },
        });
        // The tab must match the account type
        if (result.user.role !== loginRole) {
          const label = result.user.role === 'admin' ? 'Administrator' : result.user.role;
          setAuthError(`This account is a ${label} account. Choose the ${label} tab to log in.`);
          setBusy(false);
          return;
        }
      } else {
        result = await api('/auth/register', {
          method: 'POST',
          body: {
            name: form.get('name'),
            email: form.get('email'),
            password: form.get('password'),
            role: form.get('role'),
          },
        });
      }

      const { user, token } = result;
      localStorage.setItem('farmlinkUser', JSON.stringify({ ...user, token }));
      setModal(null);
      navigate('/' + user.role); // goes to /farmer, /buyer or /admin
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openModal = (name) => {
    setAuthError('');
    setModal(name);
  };

  return (
    <div className="website">

      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="logo">FarmLink</div>

          <button
            className="hamburger"
            aria-label="Toggle menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? '×' : '☰'}
          </button>

          <div className={menuOpen ? 'nav-menu open' : 'nav-menu'}>
            <div className="nav-links">
              <a href="#home" className="active" onClick={() => setMenuOpen(false)}>Home</a>
              <a href="#about" onClick={() => setMenuOpen(false)}>Modules</a>
              <a href="#products" onClick={() => setMenuOpen(false)}>Crops</a>
              <a href="#prices" onClick={() => setMenuOpen(false)}>Prices</a>
              <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
            </div>

            <div className="nav-buttons">
              <button
                className="btn-outline-light"
                onClick={() => { openModal('login'); setMenuOpen(false); }}
              >
                Login
              </button>
              <button
                className="btn-light"
                onClick={() => { openModal('register'); setMenuOpen(false); }}
              >
                Register
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="label">Crop Marketplace Platform</p>

          <h1>Direct Farmer to Buyer Crop Marketplace</h1>

          <p className="hero-description">
            A web platform where farmers list their crops and buyers browse
            listings, compare prices and place orders without intermediaries.
          </p>

          <div className="hero-buttons">
            <a href="#products" className="btn-light">Browse Crops</a>
            <button className="btn-outline-light" onClick={() => openModal('register')}>
              Register as Farmer
            </button>
          </div>
        </div>
      </section>

      {/* Modules Section */}
      <section className="section" id="about">
        <div className="section-heading">
          <p className="label dark">System Modules</p>
          <h2>What the platform provides</h2>
        </div>

        <div className="module-grid">
          <div className="card">
            <span className="module-number">Module 1</span>
            <h3>Farmer Module</h3>
            <p>
              Farmers register, add crop listings with quantity and
              expected price, and manage their products.
            </p>
          </div>

          <div className="card">
            <span className="module-number">Module 2</span>
            <h3>Buyer Module</h3>
            <p>
              Buyers search and filter crops, compare prices and
              place orders directly with farmers.
            </p>
          </div>

          <div className="card">
            <span className="module-number">Module 3</span>
            <h3>Market Price Module</h3>
            <p>
              Displays current crop prices so that both farmers and
              buyers can decide on a fair rate.
            </p>
          </div>
        </div>
      </section>

      {/* Crops Section */}
      <section className="section alt" id="products">
        <div className="section-heading">
          <p className="label dark">Marketplace</p>
          <h2>Crop Listings</h2>
        </div>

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
              <p className="crop-meta">Farmer: {crop.farmer}, {crop.place}</p>
              <button className="btn-solid" onClick={() => openModal('login')}>
                Place Order
              </button>
            </div>
          ))}
        </div>

        {visibleCrops.length === 0 && (
          <p className="empty">No crops found. Try another search or category.</p>
        )}
      </section>

      {/* Price Table */}
      <section className="section" id="prices">
        <div className="section-heading">
          <p className="label dark">Market Price Module</p>
          <h2>Crop Price List</h2>
        </div>

        <div className="table-wrap">
          <table className="price-table">
            <thead>
              <tr>
                <th>Crop</th>
                <th>Market price (₹ per kg)</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {prices.map((p) => (
                <tr key={p.crop_name}>
                  <td>{p.crop_name}</td>
                  <td>₹{num(p.price_per_kg).toFixed(2)}</td>
                  <td>{showDate(p.price_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Contact Section */}
      <section className="section alt" id="contact">
        <div className="section-heading">
          <p className="label dark">Contact</p>
          <h2>Send us a message</h2>
        </div>

        <div className="contact-wrap">
          <form className="contact-form" onSubmit={handleContact}>
            <input type="text" name="name" placeholder="Name" required />
            <input type="email" name="email" placeholder="Email" required />
            <textarea name="message" placeholder="Message" rows="4" required></textarea>
            <button type="submit" className="btn-solid fit">Send Message</button>
            {sent && <p className="success">Message sent successfully.</p>}
            {contactError && <p style={{ color: '#b3392b' }}>{contactError}</p>}
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">
          <div>
            <h3>FarmLink</h3>
            <p>Direct farmer to buyer crop marketplace.</p>
          </div>

          <p>© 2026 FarmLink. Minor Project.</p>
        </div>
      </footer>

      {/* Login / Register / Administrator Popup */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setModal(null)}>×</button>

            <h2>{modal === 'register' ? 'Register' : 'Login'}</h2>

            {modal === 'login' && (
              <div className="role-tabs">
                {['farmer', 'buyer', 'admin'].map((r) => (
                  <button
                    type="button"
                    key={r}
                    className={loginRole === r ? 'role-tab active' : 'role-tab'}
                    onClick={() => { setLoginRole(r); setAuthError(''); }}
                  >
                    {r === 'admin' ? 'Administrator' : r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
            )}

            <form key={modal} onSubmit={handleAuth}>
              {modal === 'register' && (
                <input type="text" name="name" placeholder="Full name" required />
              )}

              {modal === 'register' && (
                <select name="role" required defaultValue="">
                  <option value="" disabled>Register as</option>
                  <option value="farmer">Farmer</option>
                  <option value="buyer">Buyer</option>
                </select>
              )}

              <input type="email" name="email" placeholder="Email" required />
              <input type="password" name="password" placeholder="Password" required minLength={modal === 'register' ? 6 : undefined} />

              {authError && <p style={{ color: '#b3392b', fontSize: 14, margin: '4px 0' }}>{authError}</p>}

              <button type="submit" className="btn-solid" disabled={busy}>
                {busy ? 'Please wait...' : modal === 'register' ? 'Create Account' : 'Login'}
              </button>
            </form>

            <p className="switch">
              {modal === 'login' && loginRole !== 'admin' && (
                <>No account? <a href="#!" onClick={() => openModal('register')}>Register</a></>
              )}
              {modal === 'register' && (
                <>Already registered? <a href="#!" onClick={() => openModal('login')}>Login</a></>
              )}
            </p>
          </div>
        </div>
      )}

    </div>
  );
}

export default Home;
