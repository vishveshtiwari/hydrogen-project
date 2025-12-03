import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { handleZitadelCallback, getZitadelUserInfo } from "../utils/zitadelAuth";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const code = searchParams.get("code");
        const errorParam = searchParams.get("error");

        if (errorParam) {
          throw new Error(`Authentication failed: ${errorParam}`);
        }

        if (!code) {
          throw new Error("No authorization code received");
        }

        // Exchange code for token
        const { access_token, refresh_token } = await handleZitadelCallback(code);

        // Store tokens
        localStorage.setItem("access_token", access_token);
        if (refresh_token) {
          localStorage.setItem("refresh_token", refresh_token);
        }

        // Get user info from backend (which will create/update user)
        try {
          const profileRes = await axios.get(`${apiBaseUrl}/users/me/`, {
            headers: { Authorization: `Bearer ${access_token}` },
          });
          
          // Store user data if needed
          console.log("User authenticated:", profileRes.data);
        } catch (backendError: unknown) {
          // If backend doesn't have user endpoint, try to get from Zitadel
          console.warn("Backend user endpoint not available, using Zitadel user info:", backendError);
          try {
            const userInfo = await getZitadelUserInfo(access_token);
            console.log("User info from Zitadel:", userInfo);
          } catch (zitadelError: unknown) {
            console.error("Failed to get user info from Zitadel:", zitadelError);
          }
        }

        // Redirect to dashboard
        navigate("/dashboard");
        globalThis.location.reload();
      } catch (err: any) {
        console.error("Callback error:", err);
        setError(err.message || "Authentication failed");
        setLoading(false);
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Completing authentication...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center max-w-md p-6 bg-white rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Authentication Failed</h2>
          <p className="text-gray-700 mb-6">{error}</p>
          <button
            onClick={() => navigate("/login")}
            className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default AuthCallback;

