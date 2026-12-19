import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, num, showDate } from '../api';
import CropArt from '../components/CropArt';
import PriceChart from '../components/PriceChart';
import MarketAnalysis from '../components/MarketAnalysis';
import MspHistory from '../components/MspHistory';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLang } from '../i18n/LanguageContext';
import { cropInfo } from '../cropInfo';
import '../crops.css';
import '../App.css';

const categories = ['All', 'Grains', 'Pulses & Oilseeds', 'Vegetables'];

function Home() {
  const navigate = useNavigate();
  const { t, tCrop, tCat, tRole } = useLang();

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
      (c.name.toLowerCase().includes(search.toLowerCase()) ||
        tCrop(c.name).toLowerCase().includes(search.toLowerCase()))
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
          const label = tRole(result.user.role);
          setAuthError(t('au.wrongTab', { role: label }));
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
            aria-label={t('nav.menu')}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? '×' : '☰'}
          </button>

          <div className={menuOpen ? 'nav-menu open' : 'nav-menu'}>
            <div className="nav-links">
              <a href="#home" className="active" onClick={() => setMenuOpen(false)}>{t('nav.home')}</a>
              <a href="#crops" onClick={() => setMenuOpen(false)}>{t('nav.crops')}</a>
              <a href="#about" onClick={() => setMenuOpen(false)}>{t('nav.modules')}</a>
              <a href="#products" onClick={() => setMenuOpen(false)}>{t('nav.marketplace')}</a>
              <a href="#prices" onClick={() => setMenuOpen(false)}>{t('nav.prices')}</a>
              <a href="#analysis" onClick={() => setMenuOpen(false)}>{t('nav.analysis')}</a>
              <a href="#msp" onClick={() => setMenuOpen(false)}>{t('nav.msp')}</a>
              <a href="#contact" onClick={() => setMenuOpen(false)}>{t('nav.contact')}</a>
            </div>

            <div className="nav-buttons">
              <LanguageSwitcher />
              <button
                className="btn-outline-light"
                onClick={() => { openModal('login'); setMenuOpen(false); }}
              >
                {t('nav.login')}
              </button>
              <button
                className="btn-light"
                onClick={() => { openModal('register'); setMenuOpen(false); }}
              >
                {t('nav.register')}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="label">{t('hero.label')}</p>

          <h1>{t('hero.title')}</h1>

          <p className="hero-description">
            {t('hero.desc')}
          </p>

          <div className="hero-buttons">
            <a href="#products" className="btn-light">{t('hero.browse')}</a>
            <button className="btn-outline-light" onClick={() => openModal('register')}>
              {t('hero.registerFarmer')}
            </button>
          </div>
        </div>
      </section>

      {/* Crops on FarmLink */}
      <section className="section alt" id="crops">
        <div className="section-heading">
          <p className="label dark">{t('crops.label')}</p>
          <h2>{t('crops.title')}</h2>
        </div>

        <div className="showcase-grid">
          {cropInfo.map((info) => {
            const same = (name) => name.toLowerCase() === info.name.toLowerCase();
            const kg = crops.filter((c) => same(c.name)).reduce((sum, c) => sum + c.qty, 0);
            const market = prices.find((p) => same(p.crop_name));

            return (
              <div className="showcase-card" key={info.slug}>
                <div className="crop-photo">
                  <CropArt slug={info.slug} name={info.name} />
                </div>
                <div className="showcase-body">
                  <div className="showcase-head">
                    <h3>{tCrop(info.name)}</h3>
                    <span className="crop-tag">{tCat(info.category)}</span>
                  </div>
                  <p className="showcase-about">{t(`info.${info.slug}.about`)}</p>
                  <dl className="showcase-facts">
                    <div><dt>{t('crops.season')}</dt><dd>{t(`info.${info.slug}.season`)}</dd></div>
                    <div><dt>{t('crops.uses')}</dt><dd>{t(`info.${info.slug}.uses`)}</dd></div>
                    <div>
                      <dt>{t('crops.price')}</dt>
                      <dd>{market ? t('crops.perKg', { p: num(market.price_per_kg).toFixed(2) }) : '-'}</dd>
                    </div>
                    <div>
                      <dt>{t('crops.listed')}</dt>
                      <dd>{kg > 0 ? `${kg.toLocaleString('en-IN')} kg` : t('crops.none')}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modules Section */}
      <section className="section" id="about">
        <div className="section-heading">
          <p className="label dark">{t('mod.label')}</p>
          <h2>{t('mod.title')}</h2>
        </div>

        <div className="module-grid">
          <div className="card">
            <span className="module-number">{t('mod.n', { n: 1 })}</span>
            <h3>{t('mod.farmer')}</h3>
            <p>{t('mod.farmerDesc')}</p>
          </div>

          <div className="card">
            <span className="module-number">{t('mod.n', { n: 2 })}</span>
            <h3>{t('mod.buyer')}</h3>
            <p>{t('mod.buyerDesc')}</p>
          </div>

          <div className="card">
            <span className="module-number">{t('mod.n', { n: 3 })}</span>
            <h3>{t('mod.price')}</h3>
            <p>{t('mod.priceDesc')}</p>
          </div>
        </div>
      </section>

      {/* Crops Section */}
      <section className="section alt" id="products">
        <div className="section-heading">
          <p className="label dark">{t('mk.label')}</p>
          <h2>{t('mk.title')}</h2>
        </div>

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
              <p className="crop-meta">{t('mk.farmer', { name: crop.farmer, place: crop.place })}</p>
              <button className="btn-solid" onClick={() => openModal('login')}>
                {t('mk.order')}
              </button>
            </div>
          ))}
        </div>

        {visibleCrops.length === 0 && (
          <p className="empty">{t('mk.none')}</p>
        )}
      </section>

      {/* Price Table */}
      <section className="section" id="prices">
        <div className="section-heading">
          <p className="label dark">{t('pr.label')}</p>
          <h2>{t('pr.title')}</h2>
        </div>

        <div className="table-wrap">
          <table className="price-table">
            <thead>
              <tr>
                <th>{t('pr.crop')}</th>
                <th>{t('pr.market')}</th>
                <th>{t('pr.updated')}</th>
              </tr>
            </thead>
            <tbody>
              {prices.map((p) => (
                <tr key={p.crop_name}>
                  <td>{tCrop(p.crop_name)}</td>
                  <td>₹{num(p.price_per_kg).toFixed(2)}</td>
                  <td>{showDate(p.price_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="section-heading" style={{ marginTop: 40 }}>
          <p className="label dark">{t('tr.label')}</p>
          <h2>{t('tr.title')}</h2>
        </div>
        <PriceChart />
      </section>

      {/* Market analysis and last year's prices */}
      <section className="section alt" id="analysis">
        <div className="section-heading">
          <p className="label dark">{t('an.label')}</p>
          <h2>{t('an.title')}</h2>
          <p className="section-intro">{t('an.intro')}</p>
        </div>
        <MarketAnalysis />
      </section>

      {/* Official support prices of previous years */}
      <section className="section" id="msp">
        <div className="section-heading">
          <p className="label dark">{t('msp.label')}</p>
          <h2>{t('msp.title')}</h2>
          <p className="section-intro">{t('msp.intro')}</p>
        </div>
        <MspHistory />
      </section>

      {/* Contact Section */}
      <section className="section alt" id="contact">
        <div className="section-heading">
          <p className="label dark">{t('ct.label')}</p>
          <h2>{t('ct.title')}</h2>
        </div>

        <div className="contact-wrap">
          <form className="contact-form" onSubmit={handleContact}>
            <input type="text" name="name" placeholder={t('ct.name')} required />
            <input type="email" name="email" placeholder={t('ct.email')} required />
            <textarea name="message" placeholder={t('ct.msg')} rows="4" required></textarea>
            <button type="submit" className="btn-solid fit">{t('ct.send')}</button>
            {sent && <p className="success">{t('ct.sent')}</p>}
            {contactError && <p style={{ color: '#b3392b' }}>{contactError}</p>}
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">
          <div>
            <h3>FarmLink</h3>
            <p>{t('ft.tag')}</p>
          </div>

          <p>{t('ft.copy')}</p>
        </div>
      </footer>

      {/* Login / Register / Administrator Popup */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setModal(null)}>×</button>

            <h2>{modal === 'register' ? t('au.register') : t('au.login')}</h2>

            {modal === 'login' && (
              <div className="role-tabs">
                {['farmer', 'buyer', 'admin'].map((r) => (
                  <button
                    type="button"
                    key={r}
                    className={loginRole === r ? 'role-tab active' : 'role-tab'}
                    onClick={() => { setLoginRole(r); setAuthError(''); }}
                  >
                    {tRole(r)}
                  </button>
                ))}
              </div>
            )}

            <form key={modal} onSubmit={handleAuth}>
              {modal === 'register' && (
                <input type="text" name="name" placeholder={t('au.fullName')} required />
              )}

              {modal === 'register' && (
                <select name="role" required defaultValue="">
                  <option value="" disabled>{t('au.registerAs')}</option>
                  <option value="farmer">{t('au.farmer')}</option>
                  <option value="buyer">{t('au.buyer')}</option>
                </select>
              )}

              <input type="email" name="email" placeholder={t('au.email')} required />
              <input type="password" name="password" placeholder={t('au.password')} required minLength={modal === 'register' ? 6 : undefined} />

              {authError && <p style={{ color: '#b3392b', fontSize: 14, margin: '4px 0' }}>{authError}</p>}

              <button type="submit" className="btn-solid" disabled={busy}>
                {busy ? t('au.wait') : modal === 'register' ? t('au.create') : t('au.login')}
              </button>
            </form>

            <p className="switch">
              {modal === 'login' && loginRole !== 'admin' && (
                <>{t('au.noAccount')} <a href="#!" onClick={() => openModal('register')}>{t('au.register')}</a></>
              )}
              {modal === 'register' && (
                <>{t('au.already')} <a href="#!" onClick={() => openModal('login')}>{t('au.login')}</a></>
              )}
            </p>
          </div>
        </div>
      )}

    </div>
  );
}

export default Home;
