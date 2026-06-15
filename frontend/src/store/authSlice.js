import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../api';

export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { data } = await authAPI.login({ email, password });
      localStorage.setItem('attendx_token', data.token);
      localStorage.setItem('attendx_user', JSON.stringify(data.user));
      return data;
    } catch (err) {
      if (err.response?.data?.isUnverified) {
        return rejectWithValue(err.response.data);
      }
      return rejectWithValue(err.response?.data?.message || 'Login failed');
    }
  }
);

export const registerStudentUser = createAsyncThunk(
  'auth/registerStudent',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await authAPI.registerStudent(formData);
      return { data, email: formData.email };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Registration failed');
    }
  }
);

export const registerFacultyUser = createAsyncThunk(
  'auth/registerFaculty',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await authAPI.registerFaculty(formData);
      return { data, email: formData.email };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Registration failed');
    }
  }
);

export const verifyEmailOTP = createAsyncThunk(
  'auth/verifyEmail',
  async ({ email, otp }, { rejectWithValue }) => {
    try {
      const { data } = await authAPI.verifyEmail({ email, otp });
      localStorage.setItem('attendx_token', data.token);
      localStorage.setItem('attendx_user', JSON.stringify(data.user));
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Verification failed');
    }
  }
);

export const resendVerificationOTP = createAsyncThunk(
  'auth/resendOTP',
  async (email, { rejectWithValue }) => {
    try {
      const { data } = await authAPI.resendOTP({ email });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to resend OTP');
    }
  }
);

const initialState = {
  user: (() => {
    const stored = localStorage.getItem('attendx_user');
    return stored ? JSON.parse(stored) : null;
  })(),
  token: localStorage.getItem('attendx_token'),
  loading: false,
  error: null,
  verificationEmail: null,
  verificationPending: false,
  verificationPreviewUrl: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logoutUser(state) {
      state.user = null;
      state.token = null;
      state.error = null;
      state.verificationEmail = null;
      state.verificationPending = false;
      state.verificationPreviewUrl = null;
      localStorage.removeItem('attendx_token');
      localStorage.removeItem('attendx_user');
    },
    clearAuthError(state) {
      state.error = null;
    },
    setVerificationPending(state, action) {
      state.verificationPending = action.payload.pending;
      state.verificationEmail = action.payload.email;
    },
    setVerifiedUser(state, action) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.error = null;
      state.verificationPending = false;
      state.verificationEmail = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        // If unverified login, set unverified flow values
        if (action.payload && typeof action.payload === 'object' && action.payload.isUnverified) {
          state.verificationPending = true;
          state.verificationEmail = action.payload.email;
          state.verificationPreviewUrl = action.payload.previewUrl;
        } else if (action.meta.rejectedWithValue) {
          // Check if custom payload response is string
          state.error = action.payload;
        }
      })
      
      // Student Registration
      .addCase(registerStudentUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerStudentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.verificationPending = true;
        state.verificationEmail = action.payload.email;
        state.verificationPreviewUrl = action.payload.data.previewUrl;
      })
      .addCase(registerStudentUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Faculty Registration
      .addCase(registerFacultyUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerFacultyUser.fulfilled, (state, action) => {
        state.loading = false;
        state.verificationPending = true;
        state.verificationEmail = action.payload.email;
        state.verificationPreviewUrl = action.payload.data.previewUrl;
      })
      .addCase(registerFacultyUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Verify OTP
      .addCase(verifyEmailOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyEmailOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.verificationPending = false;
        state.verificationEmail = null;
        state.verificationPreviewUrl = null;
      })
      .addCase(verifyEmailOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Resend OTP
      .addCase(resendVerificationOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resendVerificationOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.verificationPreviewUrl = action.payload.previewUrl;
      })
      .addCase(resendVerificationOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { logoutUser, clearAuthError, setVerificationPending, setVerifiedUser } = authSlice.actions;
export default authSlice.reducer;
