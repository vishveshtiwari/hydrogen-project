import { type FC, useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import axios from "axios";
import bgimage from "../assets/images/bg_image.webp";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;
const CompleteProfile: FC = () => {
  const navigate = useNavigate();
  const { state } = useLocation() as {
    state?: {
      email?: string;
      firstName?: string;
      lastName?: string;
      password?: string;
      passwordConfirm?: string;
      isGoogleUser?: boolean;
    };
  };

  const [organization, setOrganization] = useState("");
  const [scope, setScope] = useState("");
  const [role, setRole] = useState<string>("");
  const [location, setLocation] = useState("");
  const [userEmail, setUserEmail] = useState(state?.email || "");
  const [userFirstName, setUserFirstName] = useState(state?.firstName || "");
  const [loading, setLoading] = useState(false);

  const prefillFormData = (userData: any) => {
    if (userData.organization) setOrganization(userData.organization);
    if (userData.scope_of_project) setScope(userData.scope_of_project);
    if (userData.role) setRole(userData.role);
    if (userData.location) setLocation(userData.location);
  };

  const updateUserInfo = (userData: any) => {
    setUserEmail(userData.email || "");
    setUserFirstName(userData.first_name || "");
  };

  // Fetch user info from API if it's a Google user and state is missing
  useEffect(() => {
    const fetchUserInfo = async () => {
      if (!state?.isGoogleUser || state?.email) return;
      
      const token = localStorage.getItem("access_token");
      if (!token) return;

      try {
        const response = await axios.get(`${apiBaseUrl}/users/me/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const userData = response.data;
        updateUserInfo(userData);
        prefillFormData(userData);
      } catch (error) {
        console.error("Failed to fetch user info:", error);
      }
    };
    fetchUserInfo();
  }, [state?.isGoogleUser, state?.email, apiBaseUrl]);

  const validateRegularSignup = (): string | null => {
    if (!state?.email || !state?.firstName || !state?.lastName || !state?.password || !state?.passwordConfirm) {
      return "Missing signup information. Please go back and fill all fields.";
    }
    if (state.password !== state.passwordConfirm) {
      return "Passwords do not match.";
    }
    return null;
  };

  const performRegularSignup = async (): Promise<string> => {
    const validationError = validateRegularSignup();
    if (validationError) {
      alert(validationError);
      setLoading(false);
      throw new Error(validationError);
    }

    if (!state?.email) {
      throw new Error("State is missing");
    }

    let signupRes;
    try {
      signupRes = await axios.post(
        `${apiBaseUrl}/signup/`,
        {
          first_name: state.firstName,
          last_name: state.lastName,
          email: state.email,
          username: state.email.split("@")[0],
          password1: state.password,
          password2: state.passwordConfirm,
        },
        { headers: { "Content-Type": "application/json" } }
      );
    } catch (error_: any) {
      console.error("Signup error:", error_.response?.data || error_.message || error_);
      const errorMsg = "Signup failed: " + (error_.response?.data ? JSON.stringify(error_.response.data) : error_.message);
      alert(errorMsg);
      setLoading(false);
      throw new Error(errorMsg);
    }

    const { access, refresh } = signupRes.data;
    if (!access || !refresh) {
      alert("Registration succeeded but no token was returned.");
      setLoading(false);
      throw new Error("No token returned");
    }
    localStorage.setItem("access_token", access);
    localStorage.setItem("refresh_token", refresh);
    return access;
  };

  const updateProfile = async (token: string) => {
    await axios.put(
      `${apiBaseUrl}/profile/`,
      {
        organization,
        scope_of_project: scope,
        role,
        location,
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!role) {
      alert("Please select a valid role.");
      return;
    }

    const token = localStorage.getItem("access_token");
    if (!token) {
      alert("No authentication token found. Please log in again.");
      navigate("/login");
      return;
    }

    setLoading(true);

    try {
      let authToken = token;
      
      if (state?.isGoogleUser) {
        await updateProfile(token);
      } else {
        authToken = await performRegularSignup();
        await updateProfile(authToken);
      }

      navigate("/dashboard");
      globalThis.location.reload();
    } catch (err: any) {
      if (err.message && (err.message.includes("Missing") || err.message.includes("Passwords") || err.message.includes("Signup failed"))) {
        return; // Error already handled
      }
      console.error(
        "Profile update failed:",
        err.response?.data || err.message || err
      );
      alert("Failed to save profile. Please try again.");
    } finally {
      setLoading(false);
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
      {/* Left headline */}
      <div className="absolute top-18 left-12 max-w-lg text-white drop-shadow-lg">
        <h1 className="text-5xl font-bold mb-4 leading-tight">
          {userFirstName || state?.firstName
            ? `Welcome, ${userFirstName || state?.firstName}.`
            : "Complete Your Profile."}
        </h1>
        <p className="text-lg opacity-90">
          Help us tailor your experience by telling us about your organization,
          project scope, and role.
        </p>
      </div>

      {/* Form card */}
      <div className="relative w-full max-w-md overflow-hidden p-10 rounded-2xl ml-auto mr-12">
        <h1 className="text-3xl font-bold text-center mb-8 text-white">
          Complete Your Profile
        </h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <input
            type="text"
            placeholder="Company / Organization"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
            required
          />
          <input
            type="text"
            placeholder="Location (City, Country)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
            required
          />
          <input
            type="text"
            placeholder="Scope of the Project"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400"
            required
          />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-none bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-400 appearance-none"
            required
          >
            <option value="" disabled>
              Select your role
            </option>
            <option value="Industry Engineer">Industry Engineer</option>
            <option value="Data Analyst">Data Analyst</option>
            <option value="Auditor">Auditor</option>
            <option value="Administrator">Administrator</option>
          </select>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-500 text-white py-3 rounded-lg font-bold hover:bg-green-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Saving..." : "Save & Continue"}
          </button>

          {(userEmail || state?.email) && (
            <p className="text-center text-sm text-white/80">
              Signed in as <span className="font-semibold">{userEmail || state?.email}</span>
            </p>
          )}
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

export default CompleteProfile;

 