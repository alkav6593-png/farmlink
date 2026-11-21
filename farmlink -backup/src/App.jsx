import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import FarmerDashboard from './pages/FarmerDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/farmer" element={<FarmerDashboard />} />
      <Route path="/buyer" element={<BuyerDashboard />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="*" element={<h1 style={{ padding: 40 }}>Page not found</h1>} />
    </Routes>
  );
}

export default App;