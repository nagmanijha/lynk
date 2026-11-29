import { useAuth } from '../context/AuthContext.jsx';

/**
 * Convenience hook — re-exports auth context values.
 */
export default function useAuthHook() {
  return useAuth();
}
