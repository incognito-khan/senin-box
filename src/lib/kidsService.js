import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

// Create axios instance with default config
const kidsApi = axios.create({
  baseURL: `${API_URL}/kids`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add auth token to requests - uses kids_token (separate from main app)
kidsApi.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    // Use kids-specific token
    const token = localStorage.getItem("kids_token");
    if (token) {
      config.headers.Authorization = `Token ${token}`;
    }
  }
  return config;
});

// ============================================================
// KIDS AUTHENTICATION (separate from main Senin Box)
// ============================================================

export const kidsRegister = async (data) => {
  const response = await kidsApi.post("/auth/register/", data);
  return response.data;
};

export const kidsLogin = async (email, password) => {
  const response = await kidsApi.post("/auth/login/", { email, password });
  return response.data;
};

export const kidsLogout = async () => {
  try {
    await kidsApi.post("/auth/logout/");
  } catch (e) {
    // Ignore errors on logout
  }
  localStorage.removeItem("kids_token");
  localStorage.removeItem("kids_user");
};

export const getKidsMe = async () => {
  const response = await kidsApi.get("/auth/me/");
  return response.data;
};

export const updateKidsProfile = async (data) => {
  const response = await kidsApi.put("/auth/profile/", data);
  return response.data;
};

export const kidsForgotPassword = async (email) => {
  const response = await kidsApi.post("/auth/forgot-password/", { email });
  return response.data;
};

export const kidsVerifyForgotOTP = async (email, otp) => {
  const response = await kidsApi.post("/auth/verify-forgot-otp/", {
    email,
    otp,
  });
  return response.data;
};

export const kidsResetPassword = async (resetData) => {
  const response = await kidsApi.post("/auth/reset-password/", resetData);
  return response.data;
};

// Helper to check if user is logged in as kids user
export const isKidsAuthenticated = () => {
  if (typeof window === "undefined") return false;
  return !!localStorage.getItem("kids_token");
};

// Helper to get current kids user from storage
export const getStoredKidsUser = () => {
  if (typeof window === "undefined") return null;
  const user = localStorage.getItem("kids_user");
  return user ? JSON.parse(user) : null;
};

// ============================================================
// SCHOOL MANAGEMENT
// ============================================================

export const registerSchool = async (schoolData) => {
  const response = await kidsApi.post("/schools/register/", schoolData);
  return response.data;
};

export const getMySchools = async () => {
  const response = await kidsApi.get("/schools/");
  return response.data;
};

export const getSchoolDetails = async (schoolId) => {
  const response = await kidsApi.get(`/schools/${schoolId}/`);
  return response.data;
};

export const updateSchool = async (schoolId, data) => {
  const response = await kidsApi.put(`/schools/${schoolId}/`, data);
  return response.data;
};

export const getSchoolMembers = async (schoolId) => {
  const response = await kidsApi.get(`/schools/${schoolId}/members/`);
  return response.data;
};

export const removeSchoolMember = async (schoolId, memberId) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/members/${memberId}/`,
  );
  return response.data;
};

export const updateMemberProfile = async (schoolId, data, memberId = null) => {
  const url = memberId
    ? `/schools/${schoolId}/members/${memberId}/update/`
    : `/schools/${schoolId}/my-profile/`;
  const response = await kidsApi.put(url, data);
  return response.data;
};

// Get teachers (filtered members)
export const getTeachers = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams({
    ...params,
    role: "teacher",
  }).toString();
  const response = await kidsApi.get(
    `/schools/${schoolId}/members/?${queryParams}`,
  );
  return response.data;
};

// Get students (filtered members)
export const getStudents = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams({
    ...params,
    role: "student",
  }).toString();
  const response = await kidsApi.get(
    `/schools/${schoolId}/members/?${queryParams}`,
  );
  return response.data;
};

// Update member role/details (principal only)
export const updateSchoolMember = async (schoolId, memberId, data) => {
  const response = await kidsApi.put(
    `/schools/${schoolId}/members/${memberId}/`,
    data,
  );
  return response.data;
};

// ============================================================
// SCHOOL INVITATIONS
// ============================================================

export const sendSchoolInvitation = async (schoolId, invitationData) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/invitations/send/`,
    invitationData,
  );
  return response.data;
};

export const getSchoolInvitations = async (schoolId) => {
  const response = await kidsApi.get(`/schools/${schoolId}/invitations/`);
  return response.data;
};

export const cancelSchoolInvitation = async (schoolId, invitationId) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/invitations/${invitationId}/cancel/`,
  );
  return response.data;
};

// Aliases for consistency with pages
export const getInvitations = getSchoolInvitations;
export const createInvitation = sendSchoolInvitation;
export const cancelInvitation = cancelSchoolInvitation;

export const resendInvitation = async (schoolId, invitationId) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/invitations/${invitationId}/resend/`,
  );
  return response.data;
};

export const getInvitationDetails = async (invitationCode) => {
  const response = await kidsApi.get(`/invitation/${invitationCode}/`);
  return response.data;
};

export const acceptSchoolInvitation = async (invitationCode) => {
  const response = await kidsApi.post(`/invitation/${invitationCode}/accept/`);
  return response.data;
};

// ============================================================
// CLASSROOM MANAGEMENT
// ============================================================

export const getClassrooms = async (schoolId) => {
  const response = await kidsApi.get(`/schools/${schoolId}/classrooms/`);
  return response.data;
};

export const createClassroom = async (schoolId, classroomData) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/`,
    classroomData,
  );
  return response.data;
};

export const getClassroomDetails = async (schoolId, classroomId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/`,
  );
  return response.data;
};

export const updateClassroom = async (schoolId, classroomId, data) => {
  const response = await kidsApi.put(
    `/schools/${schoolId}/classrooms/${classroomId}/`,
    data,
  );
  return response.data;
};

export const archiveClassroom = async (schoolId, classroomId) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/classrooms/${classroomId}/`,
  );
  return response.data;
};

export const unarchiveClassroom = async (schoolId, classroomId) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/unarchive/`,
  );
  return response.data;
};

export const joinClassroomByCode = async (schoolId, classroomCode) => {
  const response = await kidsApi.post(`/schools/${schoolId}/classrooms/join/`, {
    classroom_code: classroomCode,
  });
  return response.data;
};

export const getClassroomStudents = async (schoolId, classroomId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/students/`,
  );
  return response.data;
};

export const enrollStudents = async (schoolId, classroomId, studentIds) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/enroll/`,
    { student_ids: studentIds },
  );
  return response.data;
};

export const removeStudentFromClassroom = async (
  schoolId,
  classroomId,
  studentId,
) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/classrooms/${classroomId}/enroll/${studentId}/`,
  );
  return response.data;
};

export const getClassroomEnrollments = async (schoolId, classroomId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/enrollments/`,
  );
  return response.data;
};

export const generateJoinCode = async (schoolId, classroomId) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/generate-code/`,
  );
  return response.data;
};

// ============================================================
// FOLDER MANAGEMENT
// ============================================================

export const getClassroomFolders = async (
  schoolId,
  classroomId,
  parentId = null,
) => {
  const params = parentId ? `?parent_id=${parentId}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/folders/${params}`,
  );
  return response.data;
};

export const createClassroomFolder = async (
  schoolId,
  classroomId,
  folderData,
) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/folders/`,
    folderData,
  );
  return response.data;
};

export const updateClassroomFolder = async (
  schoolId,
  classroomId,
  folderId,
  data,
) => {
  const response = await kidsApi.put(
    `/schools/${schoolId}/classrooms/${classroomId}/folders/${folderId}/`,
    data,
  );
  return response.data;
};

export const deleteClassroomFolder = async (
  schoolId,
  classroomId,
  folderId,
) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/classrooms/${classroomId}/folders/${folderId}/`,
  );
  return response.data;
};

// ============================================================
// FILE MANAGEMENT
// ============================================================

export const getClassroomFiles = async (
  schoolId,
  classroomId,
  folderId = null,
  category = null,
) => {
  const params = new URLSearchParams();
  if (folderId) params.append("folder_id", folderId);
  if (category) params.append("category", category);
  const queryString = params.toString() ? `?${params.toString()}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/files/${queryString}`,
  );
  return response.data;
};

export const getPresignedUploadUrl = async (
  schoolId,
  classroomId,
  fileName,
  fileType,
) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/files/presigned-url/?file_name=${encodeURIComponent(fileName)}&file_type=${encodeURIComponent(fileType)}`,
  );
  return response.data;
};

export const confirmFileUpload = async (schoolId, classroomId, fileData) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/files/`,
    fileData,
  );
  return response.data;
};

export const getFileDetails = async (schoolId, classroomId, fileId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/files/${fileId}/`,
  );
  return response.data;
};

export const updateFile = async (schoolId, classroomId, fileId, data) => {
  const response = await kidsApi.put(
    `/schools/${schoolId}/classrooms/${classroomId}/files/${fileId}/`,
    data,
  );
  return response.data;
};

export const deleteFile = async (schoolId, classroomId, fileId) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/classrooms/${classroomId}/files/${fileId}/`,
  );
  return response.data;
};

// Alias for deleteFile
export const deleteClassroomFile = deleteFile;

// Alias for confirmFileUpload
export const createClassroomFile = async (schoolId, classroomId, fileData) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/files/`,
    fileData,
  );
  console.log(response.data, "response.data");
  return response.data;
};

export const getFileDownloadUrl = async (schoolId, classroomId, fileId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/files/${fileId}/download/`,
  );
  return response.data;
};

// ============================================================
// ANNOUNCEMENTS
// ============================================================

export const getAnnouncements = async (
  schoolId,
  classroomIdOrParams = null,
  params = {},
) => {
  let classroomId = null;
  let finalParams = params;

  // Handle flexible arguments
  if (typeof classroomIdOrParams === "object" && classroomIdOrParams !== null) {
    finalParams = classroomIdOrParams;
  } else {
    classroomId = classroomIdOrParams;
  }

  // Clean up undefined/null params
  const cleanParams = Object.fromEntries(
    Object.entries(finalParams).filter(([_, v]) => v != null),
  );

  const queryParams = new URLSearchParams(cleanParams).toString();
  const queryString = queryParams ? `?${queryParams}` : "";

  const url = classroomId
    ? `/schools/${schoolId}/classrooms/${classroomId}/announcements/${queryString}`
    : `/schools/${schoolId}/announcements/${queryString}`;

  const response = await kidsApi.get(url);
  return response.data;
};

export const createAnnouncement = async (
  schoolId,
  classroomIdOrData,
  announcementData = null,
) => {
  let classroomId = null;
  let data = announcementData;

  if (announcementData === null) {
    data = classroomIdOrData;
  } else {
    classroomId = classroomIdOrData;
  }

  const url = classroomId
    ? `/schools/${schoolId}/classrooms/${classroomId}/announcements/`
    : `/schools/${schoolId}/announcements/`;

  const response = await kidsApi.post(url, data);
  return response.data;
};

export const updateAnnouncement = async (
  schoolId,
  classroomIdOrId,
  announcementIdOrData,
  data = null,
) => {
  let classroomId = null;
  let announcementId = null;
  let finalData = data;

  if (data === null) {
    // Called as: updateAnnouncement(schoolId, announcementId, data)
    announcementId = classroomIdOrId;
    finalData = announcementIdOrData;
  } else {
    // Called as: updateAnnouncement(schoolId, classroomId, announcementId, data)
    classroomId = classroomIdOrId;
    announcementId = announcementIdOrData;
  }

  const url = classroomId
    ? `/schools/${schoolId}/classrooms/${classroomId}/announcements/${announcementId}/`
    : `/schools/${schoolId}/announcements/${announcementId}/`;

  const response = await kidsApi.put(url, finalData);
  return response.data;
};

export const deleteAnnouncement = async (
  schoolId,
  classroomIdOrId,
  announcementId = null,
) => {
  let finalClassroomId = null;
  let finalAnnouncementId = announcementId;

  if (announcementId === null) {
    // Called as: deleteAnnouncement(schoolId, announcementId)
    finalAnnouncementId = classroomIdOrId;
  } else {
    // Called as: deleteAnnouncement(schoolId, classroomId, announcementId)
    finalClassroomId = classroomIdOrId;
  }

  const url = finalClassroomId
    ? `/schools/${schoolId}/classrooms/${finalClassroomId}/announcements/${finalAnnouncementId}/`
    : `/schools/${schoolId}/announcements/${finalAnnouncementId}/`;

  const response = await kidsApi.delete(url);
  return response.data;
};

// School-wide announcements (not classroom specific)
export const getSchoolAnnouncements = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/announcements/${queryString}`,
  );
  return response.data;
};

export const createSchoolAnnouncement = async (schoolId, announcementData) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/announcements/`,
    announcementData,
  );
  return response.data;
};

export const updateSchoolAnnouncement = async (
  schoolId,
  announcementId,
  data,
) => {
  const response = await kidsApi.put(
    `/schools/${schoolId}/announcements/${announcementId}/`,
    data,
  );
  return response.data;
};

export const deleteSchoolAnnouncement = async (schoolId, announcementId) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/announcements/${announcementId}/`,
  );
  return response.data;
};

// ============================================================
// SCHOOL-WIDE FILE MANAGEMENT
// ============================================================

export const getSchoolFiles = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/files/${queryString}`,
  );
  return response.data;
};

export const deleteSchoolFile = async (schoolId, fileId) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/files/${fileId}/`,
  );
  return response.data;
};

export const downloadSchoolFile = async (schoolId, fileId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/files/${fileId}/download/`,
  );
  // Open download URL in new tab
  if (response.data.url) {
    window.open(response.data.url, "_blank");
  }
  return response.data;
};

// Delete school
export const deleteSchool = async (schoolId) => {
  const response = await kidsApi.delete(`/schools/${schoolId}/`);
  return response.data;
};

// ============================================================
// STUDENT SUBMISSIONS
// ============================================================

export const getSubmissions = async (schoolId, classroomId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/submissions/`,
  );
  return response.data;
};

// Submit an assignment
export const submitAssignment = async (
  schoolId,
  classroomId,
  assignmentFileId,
  data,
) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/assignments/${assignmentFileId}/submit/`,
    data,
  );
  return response.data;
};

// Get student submissions
export const getStudentSubmissions = async (schoolId, classroomId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/submissions/list/`,
  );
  return response.data;
};

export const reviewSubmission = async (
  schoolId,
  classroomId,
  submissionId,
  reviewData,
) => {
  const response = await kidsApi.put(
    `/schools/${schoolId}/classrooms/${classroomId}/submissions/${submissionId}/review/`,
    reviewData,
  );
  return response.data;
};

// Generate AI Summary for submission
export const generateAISummary = async (
  schoolId,
  classroomId,
  submissionId,
  force = false,
) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/submissions/${submissionId}/generate-ai-summary/`,
    { force },
  );
  return response.data;
};

// ============================================================
// ASSIGNMENTS (distinct from submissions)
// ============================================================

export const getAssignments = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/assignments/${queryString}`,
  );
  return response.data;
};

export const getClassroomAssignments = async (
  schoolId,
  classroomId,
  params = {},
) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/classrooms/${classroomId}/assignments/${queryString}`,
  );
  return response.data;
};

export const createAssignment = async (
  schoolId,
  classroomId,
  assignmentData,
) => {
  const response = await kidsApi.post(
    `/schools/${schoolId}/classrooms/${classroomId}/assignments/`,
    assignmentData,
  );
  return response.data;
};

export const updateAssignment = async (
  schoolId,
  classroomId,
  assignmentId,
  data,
) => {
  const response = await kidsApi.put(
    `/schools/${schoolId}/classrooms/${classroomId}/assignments/${assignmentId}/`,
    data,
  );
  return response.data;
};

export const deleteAssignment = async (schoolId, classroomId, assignmentId) => {
  const response = await kidsApi.delete(
    `/schools/${schoolId}/classrooms/${classroomId}/assignments/${assignmentId}/`,
  );
  return response.data;
};

// Get student's enrolled classrooms
export const getMyClassrooms = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/my-classrooms/${queryString}`,
  );
  return response.data;
};

// Get student's files across all classrooms
export const getMyFiles = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/my-files/${queryString}`,
  );
  return response.data;
};

// Get teacher's classrooms
export const getTeacherClassrooms = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/teacher-classrooms/${queryString}`,
  );
  return response.data;
};

// Get teacher's pending submissions for review
export const getPendingSubmissions = async (schoolId, params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const queryString = queryParams ? `?${queryParams}` : "";
  const response = await kidsApi.get(
    `/schools/${schoolId}/pending-submissions/${queryString}`,
  );
  return response.data;
};

// ============================================================
// DASHBOARDS
// ============================================================

export const getStudentDashboard = async (schoolId) => {
  const response = await kidsApi.get(`/schools/${schoolId}/dashboard/student/`);
  return response.data;
};

export const getTeacherDashboard = async (schoolId) => {
  const response = await kidsApi.get(`/schools/${schoolId}/dashboard/teacher/`);
  return response.data;
};

export const getPrincipalDashboard = async (schoolId) => {
  const response = await kidsApi.get(
    `/schools/${schoolId}/dashboard/principal/`,
  );
  return response.data;
};

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

export const uploadFileToStorage = async (schoolId, file, onProgress) => {
  // For now, we'll use FormData upload directly to the API
  // If needed, implement presigned URL upload here
  const formData = new FormData();
  formData.append("file", file);

  const response = await kidsApi.post(
    `/schools/${schoolId}/upload/`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total,
          );
          onProgress(percentCompleted);
        }
      },
    },
  );
  return response.data;
};

// Upload directly to presigned URL (for Contabo storage)
export const uploadToPresignedUrl = async (presignedUrl, file, onProgress) => {
  const response = await axios.put(presignedUrl, file, {
    headers: {
      "Content-Type": file.type,
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total,
        );
        onProgress(percentCompleted);
      }
    },
  });
  return response;
};

export const queryChatbot = async (message) => {
  const response = await kidsApi.post("/chatbot/", { message });
  return response.data;
};

export const getChatbotHistory = async () => {
  const response = await kidsApi.get("/chatbot/history/");
  return response.data;
};

export default kidsApi;
