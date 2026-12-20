import { Home as HomeIcon, Users, Settings as Cog } from 'lucide-react';
import { useApp } from './store.js';
import { Logo } from './components/ui.jsx';
import Home from './screens/Home.jsx';
import Process from './screens/Process.jsx';
import Studio from './screens/Studio.jsx';
import Workshop from './screens/Workshop.jsx';
import Settings from './screens/Settings.jsx';

const TABS = [
  { id: 'home', label: 'Studio', Icon: HomeIcon },
  { id: 'workshop', label: 'Workshop', Icon: Users },
  { id: 'settings', label: 'Setelan', Icon: Cog }
];

export default function App() {
  const { tab, route, setTab, toast } = useApp();
  const full = route?.name === 'studio' || route?.name === 'process';
  return (
    <>
      {!full && (
        <nav className="rail">
          <Logo />
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              <Icon size={24} strokeWidth={2.2} />{label}
            </button>
          ))}
        </nav>
      )}
      <main className="main">
        {route?.name === 'process' ? <Process key={route.key} {...route} />
          : route?.name === 'studio' ? <Studio key={route.projectId} projectId={route.projectId} />
          : tab === 'home' ? <Home />
          : tab === 'workshop' ? <Workshop />
          : <Settings />}
        {toast && <div className="toast" key={toast.id}>{toast.msg}</div>}
      </main>
    </>
  );
}
