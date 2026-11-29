import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import Login from './pages/Login.jsx';
import Chat from './pages/Chat.jsx';
import './App.css';

function AppContent() {
  const { user } = useAuth();
  return user ? (
    <SocketProvider>
      <Chat />
    </SocketProvider>
  ) : (
    <Login />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
