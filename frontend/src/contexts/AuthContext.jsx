import { createContext, useContext, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, logoutUser, setVerifiedUser } from '../store/authSlice';
import { authAPI } from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { user, token, loading } = useSelector((state) => state.auth);

  // Verify token on mount
  useEffect(() => {
    const verify = async () => {
      const savedToken = localStorage.getItem('attendx_token');
      if (savedToken) {
        try {
          const { data } = await authAPI.getMe();
          dispatch(setVerifiedUser({ user: data.user, token: savedToken }));
        } catch {
          dispatch(logoutUser());
        }
      }
    };
    verify();
  }, [dispatch]);

  const login = useCallback(async (email, password) => {
    const resultAction = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(resultAction)) {
      return resultAction.payload;
    } else {
      // Check if rejection has a payload containing custom fields (like unverified details)
      const errPayload = resultAction.payload;
      if (errPayload && typeof errPayload === 'object' && errPayload.isUnverified) {
        throw { response: { data: errPayload } };
      }
      throw { response: { data: { message: errPayload || 'Login failed.' } } };
    }
  }, [dispatch]);

  const logout = useCallback(() => {
    dispatch(logoutUser());
  }, [dispatch]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
