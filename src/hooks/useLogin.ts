import { useState } from 'react';
import {
  ApiError,
  apiPost,
  setAuthToken,
  setRefreshToken,
  setSelectedCommunity,
  setStoredUser,
} from '../config/api';
import type { StoredAdminUser } from '../config/api';

interface UseLoginProps {
  onLoginSuccess: (token: string, mobileNumber: string, user?: StoredAdminUser) => void;
  showToast: (msg: string, type: 'success' | 'error') => void;
}

const formatMobileForApi = (rawInput: string): string | null => {
  const cleaned = rawInput.replace(/[\s\-()]/g, '');
  if (!cleaned) return null;

  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1);
    return /^\d{11,13}$/.test(digits) ? cleaned : null;
  }

  if (!/^\d+$/.test(cleaned)) {
    return null;
  }

  if (cleaned.length === 10 || (cleaned.length >= 11 && cleaned.length <= 13)) {
    return cleaned;
  }

  return null;
};

const getLoginErrorMessage = (err: unknown): string => {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 401:
        return 'Invalid mobile number or password';
      case 403:
        return 'This account does not have admin access';
      case 429:
        return 'Too many attempts, please wait and try again';
      case 503:
        return 'Admin login is temporarily unavailable';
      default:
        return err.message || 'Failed to log in';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Failed to log in';
};

export const useLogin = ({ onLoginSuccess, showToast }: UseLoginProps) => {
  const [mobileInput, setMobileInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const formattedMobile = formatMobileForApi(mobileInput);
    if (!formattedMobile) {
      showToast('Please enter a valid 10-digit mobile number (or include country code)', 'error');
      return;
    }

    const trimmedPassword = password.trim();
    if (!trimmedPassword) {
      showToast('Password is required', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await apiPost('/auth/admin-login', {
        mobileNumber: formattedMobile,
        password: trimmedPassword,
      });

      if (res.success && res.data?.accessToken) {
        const user: StoredAdminUser | undefined = res.data.user;
        setAuthToken(res.data.accessToken);
        if (res.data.refreshToken) {
          setRefreshToken(res.data.refreshToken);
        }
        if (user) {
          setStoredUser(user);
          if (user.communityId) {
            setSelectedCommunity(user.communityId);
          }
        }
        showToast('Login successful', 'success');
        onLoginSuccess(res.data.accessToken, user?.mobileNumber || formattedMobile, user);
      } else {
        showToast('Invalid login response schema', 'error');
      }
    } catch (err: unknown) {
      showToast(getLoginErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return {
    mobileInput,
    setMobileInput,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    loading,
    handleLogin,
  };
};
