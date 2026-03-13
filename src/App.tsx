import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Albums from "./pages/Albums";
import Callback from "./pages/Callback";
import { isAuthenticated } from "./spotify/auth";

function RequireAuth({ children }: { children: React.ReactNode }) {
  return isAuthenticated() ? <>{children}</> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/api/auth/callback/spotify" element={<Callback />} />
      <Route
        path="/albums"
        element={
          <RequireAuth>
            <Albums />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
