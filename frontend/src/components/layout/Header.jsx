import { useState, useEffect, useRef } from 'react';
import { Bell, Menu, Search, X, Check, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { notificationsAPI } from '../../api';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

export default function Header({ onToggleSidebar }) {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const { data } = await notificationsAPI.getAll();
      setNotifications(data.data);
      setUnreadCount(data.unreadCount);
    } catch {}
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markAllRead = async () => {
    await notificationsAPI.markAllAsRead();
    fetchNotifications();
  };

  const markRead = async (id) => {
    await notificationsAPI.markAsRead(id);
    fetchNotifications();
  };

  const typeColors = {
    attendance_low: 'bg-danger-50 border-l-danger-500 dark:bg-danger-500/10',
    leave_approved: 'bg-success-50 border-l-success-500 dark:bg-success-500/10',
    leave_rejected: 'bg-danger-50 border-l-danger-500 dark:bg-danger-500/10',
    leave_request: 'bg-warning-50 border-l-warning-500 dark:bg-warning-500/10',
    session_started: 'bg-primary-50 border-l-primary-500 dark:bg-primary-500/10',
    general: 'bg-white border-l-slate-300 dark:bg-slate-800 dark:border-l-slate-600',
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 md:px-6 sticky top-0 z-30 transition-colors duration-200">
      <div className="flex items-center gap-3">
        <button
          id="sidebar-toggle"
          onClick={onToggleSidebar}
          className="btn-ghost p-2 rounded-md"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden md:block text-sm text-slate-500 dark:text-slate-400">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme Toggle */}
        <button
          id="theme-toggle"
          onClick={toggleTheme}
          className="btn-ghost p-2 rounded-md"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5 text-slate-500" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            id="notifications-btn"
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative btn-ghost p-2 rounded-md"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-danger-500 rounded-full text-white text-2xs flex items-center justify-center font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-12 w-80 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-card-md z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Notifications</h3>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Mark all read
                    </button>
                  )}
                  <button onClick={() => setNotifOpen(false)}>
                    <X className="w-4 h-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
                  </button>
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-400">No notifications</div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      onClick={() => !n.read && markRead(n._id)}
                      className={clsx(
                        'px-4 py-3 border-l-2 border-b border-slate-100 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors',
                        typeColors[n.type] || 'bg-white border-l-slate-300 dark:bg-slate-800',
                        !n.read && 'bg-opacity-60'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className={clsx('text-sm font-medium', !n.read ? 'text-slate-800 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400')}>
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="text-2xs text-slate-400 dark:text-slate-500 mt-1">
                            {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                        {!n.read && <div className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-1" />}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User chip */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center">
            <span className="text-xs font-semibold text-primary-700 dark:text-primary-400">{user?.name?.charAt(0)?.toUpperCase()}</span>
          </div>
          <div className="hidden md:block">
            <div className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-none">{user?.name}</div>
            <div className="text-2xs text-slate-400 dark:text-slate-500 mt-0.5 capitalize">{user?.role}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
