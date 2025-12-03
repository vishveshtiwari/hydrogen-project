import { type FC, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from 'jwt-decode';
const bgimage = '/bg_image.webp';

const ClientId = import.meta.env.VITE_APP_GOOGLE_CLIENT_ID;
const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const SignupContent: FC = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      axios
        .get(`${apiBaseUrl}/users/me/`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then(() => {
          // User is already logged in, can redirect if needed
        })
        .catch(() => {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
        });
    }
  }, []);

const handleGoogleSignUpSuccess = async (credentialResponse: any) => {
  try {
    if (credentialResponse.credential) {
      const decoded: any = jwtDecode(credentialResponse.credential);
      console.log("Google User Info:", decoded);

      const res = await axios.post(`${apiBaseUrl}/google-login/`, {
        access_token: credentialResponse.credential
      });

      const { access, refresh, profile_complete } = res.data; // expect profile_complete from backend
      localStorage.setItem("access_token", access);
      localStorage.setItem("refresh_token", refresh);

      if (profile_complete) {
        navigate("/dashboard");
        globalThis.location.reload();
      } else {
        navigate("/complete-profile");
      }
    }
  } catch (error) {
    console.error("Google signup error:", error);
  }
};




  return (
    <div
      className="h-full flex items-center justify-center bg-cover bg-fixed -mt-16"
      style={{
        backgroundImage: `
          linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)),
          url(${bgimage})
        `,
      }}
    >
  <div className="w-full max-w-6xl mx-auto flex flex-col md:flex-row items-start justify-between gap-10 px-6 pt-32 pb-16 md:pt-40">
        {/* Headline */}
        <div className="w-full md:w-1/2 text-white drop-shadow-lg">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            Join the Movement for a Sustainable Future.
          </h1>
          <p className="text-base md:text-lg opacity-90">
            Collaborate, innovate, and take action with insights that matter.
          </p>
          </div>
        </div>

        {/* Signup Form Card */}
  <div className="w-full max-w-md bg-transparent p-4 sm:p-8 md:p-10 text-white shadow-xl mt-42 flex flex-col justify-center min-h-[500px] sm:min-h-[600px] md:min-h-[650px] mt-16">
        <h1 className="text-3xl font-bold text-center mb-8 text-white">
          Create Your Account
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!firstName || !lastName || !email || !password || !passwordConfirm) {
              alert('Please fill all fields.');
              return;
            }
            if (password !== passwordConfirm) {
              alert('Passwords do not match.');
              return;
            }
            navigate('/complete-profile', {
              state: {
                firstName,
                lastName,
                email,
                password,
                passwordConfirm
              }
            });
          }}
          className="space-y-5"
        >
          <div className="flex gap-4">
            <input
              type="text"
              placeholder="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-1/2 px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
              required
            />
            <input
              type="text"
              placeholder="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-1/2 px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
              required
            />
          </div>
          <input
            type="email"
            placeholder="Email ID"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
            required
          />
          <input
            type="password"
            placeholder="Confirm Password"
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
            required
          />
          <button
            type="submit"
            className="w-full bg-green-500 text-white py-3 rounded-lg font-bold hover:bg-green-600 transition-all"
          >
            Next
          </button>
          {/* Google Sign-In Button (below the main button) */}
          <div className="w-full flex justify-center mt-4">
            <GoogleLogin
              onSuccess={handleGoogleSignUpSuccess}
              onError={() => console.error("Google signup failed")}
              theme="filled_blue"
              size="large"
              width="100%"
            />
          </div>
          <p className="text-center text-sm text-white mt-2">
            Already have an account?{" "}
            <Link to="/login" className="text-green-400 hover:underline font-bold">
              Log In
            </Link>
          </p>
        </form>
      </div>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Floresans:wght@400;700&display=swap');
          .font-floresans { font-family: "Floresans", sans-serif; }
          .text-dark-gray { color: #303030; }
          .text-dusty-gray { color: #999999; }
        `}
      </style>
      {/* Footer */}
      <footer className="fixed bottom-0 left-0 w-full py-4 px-8 flex items-center justify-between bg-white/80 dark:bg-gray-900/80 text-gray-700 dark:text-gray-300 text-sm z-30 shadow backdrop-blur-md">
        <span>© 2025 Hydrogen LCA. All rights reserved.</span>
        <div>
          <Link to="/privacy-policy" className="mr-6 hover:underline">Privacy Policy</Link>
          <Link to="/terms-of-service" className="hover:underline">Terms of Service</Link>
        </div>
      </footer>
  
    </div>
  );
};

const Signup: FC = () => {
  
  return (  <GoogleOAuthProvider clientId={ClientId}>
  <SignupContent />
  </GoogleOAuthProvider>);
};

export default Signup;
