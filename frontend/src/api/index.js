import api from './axios';

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  registerStudent: (data) => api.post('/auth/register/student', data),
  registerFaculty: (data) => api.post('/auth/register/faculty', data),
  verifyEmail: (data) => api.post('/auth/verify-email', data),
  resendOTP: (data) => api.post('/auth/resend-otp', data),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  // Students
  getStudents: (params) => api.get('/admin/students', { params }),
  createStudent: (data) => api.post('/admin/students', data),
  updateStudent: (id, data) => api.put(`/admin/students/${id}`, data),
  deleteStudent: (id) => api.delete(`/admin/students/${id}`),
  // Faculty
  getFaculty: (params) => api.get('/admin/faculty', { params }),
  createFaculty: (data) => api.post('/admin/faculty', data),
  updateFaculty: (id, data) => api.put(`/admin/faculty/${id}`, data),
  deleteFaculty: (id) => api.delete(`/admin/faculty/${id}`),
  // Departments
  getDepartments: () => api.get('/admin/departments'),
  createDepartment: (data) => api.post('/admin/departments', data),
  updateDepartment: (id, data) => api.put(`/admin/departments/${id}`, data),
  deleteDepartment: (id) => api.delete(`/admin/departments/${id}`),
  // Subjects
  getSubjects: (params) => api.get('/admin/subjects', { params }),
  createSubject: (data) => api.post('/admin/subjects', data),
  updateSubject: (id, data) => api.put(`/admin/subjects/${id}`, data),
  deleteSubject: (id) => api.delete(`/admin/subjects/${id}`),
  // Timetables
  getTimetables: (params) => api.get('/admin/timetables', { params }),
  createTimetable: (data) => api.post('/admin/timetables', data),
  updateTimetable: (id, data) => api.put(`/admin/timetables/${id}`, data),
  deleteTimetable: (id) => api.delete(`/admin/timetables/${id}`),
};

export const facultyAPI = {
  getDashboard: () => api.get('/faculty/dashboard'),
  getSessions: (params) => api.get('/faculty/sessions', { params }),
  getActiveSession: () => api.get('/faculty/active-session'),
  createSession: (data) => api.post('/faculty/sessions', data),
  refreshQR: (sessionId) => api.post(`/faculty/sessions/${sessionId}/refresh-qr`),
  endSession: (sessionId) => api.put(`/faculty/sessions/${sessionId}/end`),
  getSessionAttendance: (sessionId) => api.get(`/faculty/sessions/${sessionId}/attendance`),
};

export const studentAPI = {
  getDashboard: () => api.get('/student/dashboard'),
  markAttendance: (data) => api.post('/student/mark-attendance', data),
  getAttendance: (params) => api.get('/student/attendance', { params }),
  getSubjects: () => api.get('/student/subjects'),
  applyLeave: (data) => api.post('/student/leaves', data),
  getMyLeaves: () => api.get('/student/leaves'),
  getAllLeaves: (params) => api.get('/student/all-leaves', { params }),
  reviewLeave: (id, data) => api.put(`/student/leaves/${id}/review`, data),
};

export const analyticsAPI = {
  getOverview: () => api.get('/analytics/overview'),
  getSubjectWise: () => api.get('/analytics/subject-wise'),
  getStudentWise: (params) => api.get('/analytics/student-wise', { params }),
  getFacultyWise: () => api.get('/analytics/faculty-wise'),
  getHeatmap: () => api.get('/analytics/heatmap'),
};

export const reportsAPI = {
  downloadCSV: (params) => api.get('/reports/csv', { params, responseType: 'blob' }),
  downloadExcel: (params) => api.get('/reports/excel', { params, responseType: 'blob' }),
  downloadPDF: (params) => api.get('/reports/pdf', { params, responseType: 'blob' }),
};

export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/mark-all-read'),
  delete: (id) => api.delete(`/notifications/${id}`),
};
