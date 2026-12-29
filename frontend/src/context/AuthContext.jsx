
import { createContext, useContext, useEffect, useState } from "react";
import { authAPI } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [photoRevision, setPhotoRevision] = useState(0);

  useEffect(() => {
    let active = true;
    let objectUrl;

    if (!user?.id) {
      setProfilePhotoUrl(null);
      return () => { active = false; };
    }

    authAPI.getProfilePhoto()
      .then(({ data }) => {
        objectUrl = URL.createObjectURL(data);
        if (active) setProfilePhotoUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {
        if (active) setProfilePhotoUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user?.id, photoRevision]);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await authAPI.getMe();
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem("access_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const acceptLoginResponse = (data) => {
    if (data.mfa_required) {
      localStorage.removeItem("access_token");
      setUser(null);
    } else {
      if (!data.access_token || !data.user) {
        throw new Error("The login response was incomplete.");
      }
      localStorage.setItem("access_token", data.access_token);
      setUser(data.user);
    }
    return data;
  };

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    return acceptLoginResponse(response.data);
  };

  const googleLogin = async (credential) => {
    const response = await authAPI.googleLogin(credential);
    return acceptLoginResponse(response.data);
  };

  const verifyTwoFactorLogin = async (challengeToken, code) => {
    const response = await authAPI.verifyTwoFactorLogin(challengeToken, code);
    return acceptLoginResponse(response.data);
  };

  const register = async (formData) => {
    const response = await authAPI.register(formData);
    return response.data;
  };

  const updateProfile = async (profileData) => {
    const response = await authAPI.updateProfile(profileData);
    setUser(response.data);
    return response.data;
  };

  const refreshProfilePhoto = () => {
    setPhotoRevision((revision) => revision + 1);
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } finally {
      localStorage.removeItem("access_token");
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ 
        user,
      loading,
      login,
      googleLogin,
        verifyTwoFactorLogin,
      register,
      logout,
      updateProfile,
      profilePhotoUrl,
      refreshProfilePhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
