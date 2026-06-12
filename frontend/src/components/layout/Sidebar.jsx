import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, Calendar,
  ClipboardList, QrCode, History, FileText, BarChart2, Bell,
  LogOut, Building2, ChevronRight, UserSquare, Sun, Moon
} from 'lucide-react';
import clsx from 'clsx';

const adminNav = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin/dashboard' },
  { label: 'Students', icon: GraduationCap, to: '/admin/students' },
  { label: 'Faculty', icon: UserSquare, to: '/admin/faculty' },
  { label: 'Departments', icon: Building2, to: '/admin/departments' },
  { label: 'Subjects', icon: BookOpen, to: '/admin/subjects' },
  { label: 'Timetable', icon: Calendar, to: '/admin/timetable' },
  { label: 'Analytics', icon: BarChart2, to: '/admin/analytics' },
  { label: 'Reports', icon: FileText, to: '/admin/reports' },
  { label: 'Leave Requests', icon: ClipboardList, to: '/admin/leaves' },
];

const facultyNav = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/faculty/dashboard' },
  { label: 'Take Attendance', icon: QrCode, to: '/faculty/session' },
  { label: 'Past Sessions', icon: History, to: '/faculty/sessions' },
  { label: 'Leave Requests', icon: ClipboardList, to: '/faculty/leaves' },
  { label: 'Analytics', icon: BarChart2, to: '/faculty/analytics' },
  { label: 'Reports', icon: FileText, to: '/faculty/reports' },
];

const studentNav = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/student/dashboard' },
  { label: 'Mark Attendance', icon: QrCode, to: '/student/scan' },
  { label: 'Attendance History', icon: History, to: '/student/attendance' },
  { label: 'My Subjects', icon: BookOpen, to: '/student/subjects' },
  { label: 'Leave Application', icon: ClipboardList, to: '/student/leave' },
];

const navByRole = { admin: adminNav, faculty: facultyNav, student: studentNav };

export default function Sidebar({ collapsed, onCollapse }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const nav = navByRole[user?.role] || [];

  return (
    <div
      className={clsx(
        'flex flex-col bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-screen sticky top-0 transition-all duration-200',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-slate-200 dark:border-slate-700 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center flex-shrink-0">
          <QrCode className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-none">AttendX</div>
            <div className="text-2xs text-slate-400 dark:text-slate-500 mt-0.5 uppercase tracking-wider">
              {user?.role} Portal
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {nav.map(({ label, icon: Icon, to }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              clsx(
                'sidebar-link',
                isActive && 'active',
                collapsed && 'justify-center px-2'
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Theme Toggle + User + Logout */}
      <div className="border-t border-slate-200 dark:border-slate-700 p-3 flex-shrink-0 space-y-2">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className={clsx(
            'sidebar-link w-full',
            collapsed && 'justify-center px-2'
          )}
          title={collapsed ? (isDark ? 'Light Mode' : 'Dark Mode') : undefined}
        >
          {isDark ? (
            <Sun className="w-4 h-4 flex-shrink-0 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 flex-shrink-0" />
          )}
          {!collapsed && (
            <div className="flex items-center justify-between flex-1">
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
              <div className="theme-toggle">
                <span className="theme-toggle-knob" />
              </div>
            </div>
          )}
        </button>

        {/* User info */}
        {!collapsed && (
          <div className="flex items-center gap-3 px-2 py-2 rounded-md bg-slate-50 dark:bg-slate-700/50">
            <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-primary-700 dark:text-primary-400">
                {user?.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{user?.name}</div>
              <div className="text-xs text-slate-400 dark:text-slate-500 truncate">{user?.email}</div>
            </div>
          </div>
        )}

        {/* Logout */}
        <button
          onClick={logout}
          className={clsx(
            'sidebar-link w-full text-danger-600 hover:bg-danger-50 hover:text-danger-700 dark:text-danger-500 dark:hover:bg-danger-500/10 dark:hover:text-danger-500',
            collapsed && 'justify-center px-2'
          )}
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}
