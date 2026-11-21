import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../App.css';

// Sample data. Prices are examples, not real market rates.
const crops = [
  { id: 1, name: 'Wheat', category: 'Grains', price: 2425, qty: 120, farmer: 'Ramesh Patel', place: 'Sehore' },
  { id: 2, name: 'Rice', category: 'Grains', price: 2300, qty: 90, farmer: 'Sunita Devi', place: 'Hoshangabad' },
  { id: 3, name: 'Soybean', category: 'Pulses & Oilseeds', price: 4892, qty: 60, farmer: 'Mohan Verma', place: 'Vidisha' },
  { id: 4, name: 'Chickpea', category: 'Pulses & Oilseeds', price: 5650, qty: 45, farmer: 'Anil Yadav', place: 'Raisen' },
  { id: 5, name: 'Tomato', category: 'Vegetables', price: 1800, qty: 30, farmer: 'Kavita Singh', place: 'Bhopal' },
  { id: 6, name: 'Onion', category: 'Vegetables', price: 1500, qty: 80, farmer: 'Deepak Joshi', place: 'Indore' },
];

const categories = ['All', 'Grains', 'Pulses & Oilseeds', 'Vegetables'];

function Home() {
  const navigate = useNavigate();

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null, 'login', 'register' or 'admin'
  const [sent, setSent] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginRole, setLoginRole] = useState('farmer'); // tab chosen in the Login popup

  const visibleCrops = crops.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      c.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleContact = (e) => {
    e.preventDefault(); // stops the page from reloading
    setSent(true);
    e.target.reset();
  };

  // DEMO ONLY: later the server will check the database and return the real role.
  const handleAuth = (e) => {
    e.preventDefault();

    const form = new FormData(e.target);
    const email = form.get('email');
    const name = form.get('name') || email.split('@')[0];
    const role = modal === 'login' ? loginRole : form.get('role'); // farmer, buyer or admin

    localStorage.setItem('farmlinkUser', JSON.stringify({ name, email, role }));
    setModal(null);
    navigate('/' + role); // goes to /farmer, /buyer or /admin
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
                onClick={() => { setModal('login'); setMenuOpen(false); }}
              >
                Login
              </button>
              <button
                className="btn-light"
                onClick={() => { setModal('register'); setMenuOpen(false); }}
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
            <button className="btn-outline-light" onClick={() => setModal('register')}>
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
                ₹{crop.price.toLocaleString('en-IN')} <small>per quintal</small>
              </p>
              <p className="crop-meta">Available: {crop.qty} quintals</p>
              <p className="crop-meta">Farmer: {crop.farmer}, {crop.place}</p>
              <button className="btn-solid" onClick={() => setModal('login')}>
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
                <th>Category</th>
                <th>Price (₹ per quintal)</th>
                <th>Quantity (quintals)</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              {crops.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.category}</td>
                  <td>₹{c.price.toLocaleString('en-IN')}</td>
                  <td>{c.qty}</td>
                  <td>{c.place}</td>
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
            <input type="text" placeholder="Name" required />
            <input type="email" placeholder="Email" required />
            <textarea placeholder="Message" rows="4" required></textarea>
            <button type="submit" className="btn-solid fit">Send Message</button>
            {sent && <p className="success">Message sent successfully.</p>}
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
                    onClick={() => setLoginRole(r)}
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
              <input type="password" name="password" placeholder="Password" required />

              <button type="submit" className="btn-solid">
                {modal === 'register' ? 'Create Account' : 'Login'}
              </button>
            </form>

            <p className="switch">
              {modal === 'login' && loginRole !== 'admin' && (
                <>No account? <a href="#!" onClick={() => setModal('register')}>Register</a></>
              )}
              {modal === 'register' && (
                <>Already registered? <a href="#!" onClick={() => setModal('login')}>Login</a></>
              )}
            </p>
          </div>
        </div>
      )}

    </div>
  );
}

export default Home;
