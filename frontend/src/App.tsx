import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { ConnectButton } from '@iota/dapp-kit';
import Dashboard from './pages/Dashboard';
import RecordTrade from './pages/RecordTrade';
import VerifyScore from './pages/VerifyScore';
import TradeFinance from './pages/TradeFinance';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2">
                <img src="/logo.svg" alt="Tessera" className="h-8 w-auto" />
                <span className="text-xl font-bold text-gray-900">Tessera</span>
              </div>
              <div className="flex gap-4">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-sm font-medium ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`
                  }
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/trade"
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-sm font-medium ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`
                  }
                >
                  Record Trade
                </NavLink>
                <NavLink
                  to="/verify"
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-sm font-medium ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`
                  }
                >
                  Verify Score
                </NavLink>
                <NavLink
                  to="/finance"
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-sm font-medium ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`
                  }
                >
                  Trade Finance
                </NavLink>
              </div>
            </div>
            <ConnectButton />
          </div>
        </nav>
        <main className="max-w-7xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/trade" element={<RecordTrade />} />
            <Route path="/verify" element={<VerifyScore />} />
            <Route path="/finance" element={<TradeFinance />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
