import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import Login from './pages/Login.jsx';
import Chat from './pages/Chat.jsx';
import './App.css';

/**
 * Minimal route gate rendering the authenticated chat workspace
 * inside a SocketProvider or the public Login screen.
 */
function AppContent() {
  const { user } = useAuth();

  return (
    <div className="app-shell">
      {user ? (
        <SocketProvider>
          <Chat />
        </SocketProvider>
      ) : (
        <Login />
      )}
    </div>
  );
}

/**
 * Root application component wrapping state in AuthProvider.
 */
export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
