import { type FC, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import bgimage from "../assets/images/bg_image.webp";
import { useAuth } from "../context/AuthContext";


const ClientId = import.meta.env.VITE_APP_GOOGLE_CLIENT_ID;
const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;
const LoginContent: FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login, loginWithZitadel } = useAuth(); 
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
      if (rememberMe) {
        localStorage.setItem("remember_me", "true");
      }
      navigate("/dashboard");
      globalThis.location.reload();
    } catch (error: any) {
      console.error("Login failed", error);
      setError(error.response?.data?.error || error.message || "Login failed. Please try again.");
    }
  };

  const handleZitadelLogin = async () => {
    setError(null);
    try {
      await loginWithZitadel();
      // User will be redirected to Zitadel
    } catch (error: any) {
      console.error("Zitadel login failed", error);
      setError(error.message || "Zitadel login failed. Please try again.");
    }
  };

  const handleGoogleLoginSuccess = async (credentialResponse: any) => {
    try {
      if (credentialResponse.credential) {
        const decoded: any = jwtDecode(credentialResponse.credential);
        console.log("Google User Info:", decoded);

        const res = await fetch(`${apiBaseUrl}/google-login/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_token: credentialResponse.credential }),
        });

        const data = await res.json();
        localStorage.setItem("access_token", data.access);
        localStorage.setItem("refresh_token", data.refresh);

        navigate("/dashboard");
        globalThis.location.reload();
      }
    } catch (error) {
      console.error("Google login error:", error);
    }
  };

  return (
    <div
      className="fixed inset-0 min-h-screen w-full bg-cover bg-center flex flex-col md:flex-row items-center justify-center px-4 md:px-6"
      style={{
        backgroundImage: `
          linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)),
          url(${bgimage})
        `,
      }}
    >
      {/* Headline (Left side) */}
      <div className="w-full md:w-1/2 flex flex-col items-center md:items-start md:justify-center md:static absolute top-6 left-0 px-2 md:px-12 z-10 text-white drop-shadow-lg mb-8 md:mb-0">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 leading-tight text-center md:text-left">
          Powering the Future, <span className="text-green-400">Sustainably.</span>
        </h1>
        <p className="text-base sm:text-lg opacity-90 text-center md:text-left">
          Driving change with data, insight, and innovation.
        </p>
      </div>

      {/* Login Form Card */}
      <div className="relative w-full max-w-md bg-transparent overflow-hidden p-6 sm:p-8 md:p-10 rounded-2xl mx-auto md:ml-auto md:mr-12 z-20">
        <h1 className="text-2xl sm:text-3xl font-bold text-center mb-8 text-white">
          Welcome Back! Enter your credentials to Log In
        </h1>
        
        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-200 text-sm">
            {error}
          </div>
        )}

        {/* Zitadel Login Button - Only shown if Zitadel is configured */}
        {import.meta.env.VITE_ZITADEL_ISSUER && import.meta.env.VITE_ZITADEL_CLIENT_ID && (
          <>
            <div className="mb-6">
              <button
                type="button"
                onClick={handleZitadelLogin}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Login with Zitadel
              </button>
            </div>

            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/30"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-transparent text-white/70">Or continue with</span>
              </div>
            </div>
          </>
        )}

        <form onSubmit={handleLogin} className="space-y-5 sm:space-y-6">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email ID"
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-sm text-white gap-2">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 text-green-500 rounded"
                style={{ accentColor: "#2EAF70" }}
              />
              <span>Remember Me</span>
            </label>
            <Link to="/forgot-password" className="hover:underline text-green-400 mt-2 sm:mt-0">
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            className="w-full bg-green-500 text-white py-3 rounded-lg font-bold hover:bg-green-600 transition-all"
          >
            Log In
          </button>

          {/* Google Login */}
          <div className="w-full flex justify-center mt-4">
            <GoogleLogin
              onSuccess={handleGoogleLoginSuccess}
              onError={() => console.error("Google login failed")}
              theme="filled_blue"
              size="large"
            />
          </div>
        </form>

        <p className="mt-6 text-center text-gray-300">
          Don’t have an account?{' '}
          <Link to="/signup" className="text-green-400 hover:underline">
            Sign Up
          </Link>
        </p>
      </div>

      {/* Footer */}
      <footer className="absolute bottom-0 left-0 w-full py-4 px-8 flex items-center justify-between bg-white/80 dark:bg-gray-900/80 text-gray-700 dark:text-gray-300 text-sm z-30 shadow backdrop-blur-md">
        <span>© 2025 Hydrogen LCA. All rights reserved.</span>
        <div>
          <Link to="/privacy-policy" className="mr-6 hover:underline">Privacy Policy</Link>
          <Link to="/terms-of-service" className="hover:underline">Terms of Service</Link>
        </div>
      </footer>
    </div>

  );
};

const LoginPage: FC = () => (
  <GoogleOAuthProvider clientId={ClientId}>
    <LoginContent />
  </GoogleOAuthProvider>
);

export default LoginPage;
