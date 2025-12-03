import {
  createContext,
  useContext,
  useState,
  type FC,
  type ReactNode,
  useEffect,
  useMemo,
} from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { initiateZitadelLogin, getZitadelUserInfo, isZitadelEnabled } from "../utils/zitadelAuth";

interface User {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  organization?: string;
  role?: string;
  scope_of_project?: string;
  location?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  loginWithZitadel: () => Promise<void>;
  logout: () => void;
  register: (email: string, pass: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

export const AuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      // Try to get user info from backend
      axios
        .get(`${apiBaseUrl}/users/me/`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => setUser(res.data))
        .catch(async () => {
          // If backend fails and Zitadel is enabled, try to get user info from Zitadel token
          if (isZitadelEnabled()) {
            try {
              const userInfo = await getZitadelUserInfo(token);
              // Map Zitadel user info to our User interface
              setUser({
                id: userInfo.sub || userInfo.user_id || '',
                email: userInfo.email || userInfo.preferred_username || '',
                first_name: userInfo.given_name || userInfo.first_name || '',
                last_name: userInfo.family_name || userInfo.last_name || '',
                organization: userInfo.organization || '',
                location: userInfo.location || '',
              });
              return; // Success, don't clear tokens
            } catch (err) {
              console.error("Failed to get user info from Zitadel:", err);
            }
          }
          // If both fail (or Zitadel not enabled), clear token and redirect to login
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, pass: string) => {
    try {
      // Fallback for email/password login (if backend still supports it)
      const res = await axios.post(`${apiBaseUrl}/login/`, {
        email,
        password: pass,
      });

      const { access, refresh, key } = res.data;
      const token = access || key;

      if (!token) throw new Error("No token returned");

      localStorage.setItem("access_token", token);
      if (refresh) localStorage.setItem("refresh_token", refresh);

      const profileRes = await axios.get(
        `${apiBaseUrl}/users/me/`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setUser(profileRes.data);
      navigate("/dashboard");
    } catch (err) {
      console.error("Login failed:", err);
      throw err;
    }
  };

  const loginWithZitadel = async () => {
    if (!isZitadelEnabled()) {
      throw new Error('Zitadel is not configured. Please use email/password login.');
    }
    try {
      await initiateZitadelLogin();
      // User will be redirected to Zitadel, then back to callback
    } catch (err) {
      console.error("Zitadel login failed:", err);
      throw err;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login");
  };

  const register = async (email: string, pass: string) => {
    // Registration is handled through Zitadel
    console.log("Registration is handled through Zitadel. Please use Zitadel login.");
    throw new Error("Registration is handled through Zitadel. Please use Zitadel login.");
  };

  const value = useMemo(
    () => ({ user, loading, login, loginWithZitadel, logout, register }),
    [user, loading]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
