import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navigation from './components/Navigation';
import Home from './pages/home/Home';
import Solutions from './pages/solutions/Solutions';
import Screens from './pages/screens/Screens';
import Media from './pages/media/Media';
import Scheduling from './pages/scheduling/Scheduling';

function App() {
  return (
    <Router>
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/solutions" element={<Solutions />} />
        <Route path="/screens" element={<Screens />} />
        <Route path="/media" element={<Media />} />
        <Route path="/scheduling" element={<Scheduling />} />
      </Routes>
    </Router>
  );
}

export default App;
