import { emitToast } from "../toast/toastEvents";
import { API_ROOT } from "../config/api";

export const authStorage = {
  getToken: () => localStorage.getItem("brixlift_admin_token"),
  setSession: ({ token, user }) => {
    localStorage.setItem("brixlift_admin_token", token);
    localStorage.setItem("brixlift_admin_user", JSON.stringify(user));
  },
  getUser: () => {
    const raw = localStorage.getItem("brixlift_admin_user");
    return raw ? JSON.parse(raw) : null;
  },
  clear: () => {
    localStorage.removeItem("brixlift_admin_token");
    localStorage.removeItem("brixlift_admin_user");
  },
};

async function request(path, options = {}, silent = false) {
  const headers = new Headers(options.headers);
  const token = authStorage.getToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_ROOT}${path}`, { ...options, headers });

  if (!response.ok) {
    const message = await readErrorMessage(response);
    if (!silent) emitToast(message);
    const error = new Error(message);
    error.toastShown = !silent;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

async function requestBlob(path, options = {}) {
  const headers = new Headers(options.headers);
  const token = authStorage.getToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_ROOT}${path}`, { ...options, headers });

  if (!response.ok) {
    const message = await readErrorMessage(response);
    emitToast(message);
    const error = new Error(message);
    error.toastShown = true;
    throw error;
  }

  return response.blob();
}

async function readErrorMessage(response) {
  try {
    const payload = await response.json();
    return (
      payload.errorDescription || payload.message ||
      payload.error ||
      `Request failed with status ${response.status}`
    );
  } catch {
    return `Request failed with status ${response.status}`;
  }
}

function post(path, body) {
  return request(path, { method: "POST", body: JSON.stringify(body) });
}

function postForm(path, formData) {
  return request(path, { method: "POST", body: formData });
}

function toQueryString(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, value);
    }
  });
  const query = params.toString();
  return query ? `?${query}` : "";
}

function patch(path, body) {
  return request(path, { method: "PATCH", body: JSON.stringify(body) });
}

function put(path, body) {
  return request(path, { method: "PUT", body: JSON.stringify(body) });
}

function deleteRequest(path, body) {
  return request(path, {
    method: "DELETE",
    body: body ? JSON.stringify(body) : undefined,
  });
}

export const crmApi = {
  getVisitors: () => request("/visitors"),
  login: (payload) => post("/auth/login", payload),
  signup: (payload) => post("/auth/signup", payload),
  getMe: () => request("/me"),
  getUsers: () => request("/users"),
  getAssignableUsers: () => request("/users/assignees"),
  createUser: (payload) => post("/users", payload),
  getDashboardSummary: () => request("/dashboard/summary"),
  getDashboardPipeline: () => request("/dashboard/pipeline"),
  getDashboardTasks: () => request("/dashboard/tasks"),
  getActivities: () => request("/activities"),
  getNotifications: () => request("/notifications"),
  markNotificationRead: (id) => patch(`/notifications/${id}/read`, {}),
  markAllNotificationsRead: () => patch("/notifications/read-all", {}),
  pendingVisits: () => request("/site-visits/pending"),
  visits: (from,until) => request(`/site-visits?from=${from}&until=${until}`),
  requestVisit: data => post("/site-visits",data),
  changeVisit: (id,data) => patch(`/site-visits/${id}`,data),
  salesHistory: id => request(`/leads/${id}/sales`),
  salesAction: (id,data) => post(`/leads/${id}/sales`,data),
  salesRules: () => request("/sales-rules"),
  saveRules: data => post("/sales-rules",data),
  getLeads: (params = {}) => request(`/leads${toQueryString(params)}`),
  createLead: (payload) => post("/leads", payload),
  updateLead: (id, payload) => patch(`/leads/${id}`, payload),
  deleteLead: (id, payload) => deleteRequest(`/leads/${id}`, payload),
  convertLeadToCustomer: (id) => post(`/leads/${id}/convert-to-customer`),
  getLeadFilters: () => request("/filters/leads"),
  uploadLeadsExcel: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return postForm("/leads/excel/upload", formData);
  },
  downloadLeadsExcel: (filters) =>
    requestBlob(`/leads/excel/download${toQueryString(filters)}`),
  buyer: (id) => request(`/customers/${id}`),
  withdraw: (id) => post(`/customers/${id}/withdraw`, {}),
  getCustomers: () => request("/customers"),
  updateCustomer: (id, payload) => patch(`/customers/${id}`, payload),
  openMedia: (id,name) => post("/projects/media?" + new URLSearchParams(id ? {project:id} : {name:name || "project"}),{}),
  uploadProjectMedia: (session,file,category) => {
    const data = new FormData();
    data.append("file",file);
    data.append("category",category);
    return postForm(`/projects/media/${session}`,data);
  },
  brochures: session => request(`/projects/media/${session}/brochures`),
  brochureJob: path => request(path),
  pagePreview: (path,page,full,signal) => requestBlob(`${path}/${page}?full=${full}`,{signal}),
  reviewBrochure: (path,pages,approve) => post(`${path}/review?approve=${approve}`,pages),
  retryBrochure: path => post(path+"/retry",{}),
  getProject: id => request(`/projects/${id}`),
  importProject: project => post("/projects/imports", { project }),
  importStatus: token => request(`/projects/imports/${token}`),
  getProjects: () => request("/projects"),
  createProject: payload => post("/projects/manual", payload),
  editProject: (id, changes) => patch(`/projects/${id}/details`, changes),
  updateProject: (id, payload) => patch(`/projects/${id}`, payload),
  getCareerPosts: () => request("/career-posts"),
  createCareerPost: (payload) => post("/career-posts", payload),
  updateCareerPost: (id, payload) => patch(`/career-posts/${id}`, payload),
  deleteCareerPost: (id) => deleteRequest(`/career-posts/${id}`),
  getLinkListing: path => request(path.replace(/^\/api\//, "/"),{},true),
  searchLinkTargets: (category,params,signal) => {
    const properties=category==="Properties";
    const path=properties?"/properties/listings":"/public/projects";
    const filters=properties?{...params,status:"AVAILABLE"}:params;
    return request(path+toQueryString(filters),{signal},true);
  },
  getBlogPosts: () => request("/blog-posts"),
  createBlogPost: (payload) => post("/blog-posts", payload),
  updateBlogPost: (id, payload) => patch(`/blog-posts/${id}`, payload),
  deleteBlogPost: (id) => deleteRequest(`/blog-posts/${id}`),
  uploadBlogImage: (file, blogName) => {
    const formData = new FormData();
    formData.append("image", file);
    if (blogName) formData.append("blogName", blogName);
    return postForm("/blog-posts/images", formData);
  },
  getReports: () => request("/reports"),
  getMailImportSettings: () => request("/settings/mail-import"),
  updateMailImportSettings: (payload) => patch("/settings/mail-import", payload),
  getProperties: () => request("/staff/properties"),
  getProperty: (id) => request(`/staff/properties/${id}`),
  createProperty: (payload) => post("/properties", payload),
  updateProperty: (id, payload) => put(`/properties/${id}`, payload),
  deleteProperty: (id) => deleteRequest(`/properties/${id}`),
  uploadPropertyImages: (files, projectName) => {
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("images", file));
    if (projectName) formData.append("projectName", projectName);
    return postForm("/properties/images", formData);
  },
  uploadPropertyBrochure: (file, projectName) => {
    const formData = new FormData();
    formData.append("brochure", file);
    if (projectName) formData.append("projectName", projectName);
    return postForm("/properties/brochure", formData);
  },
  uploadPropertyPromoVideo: (file, projectName) => {
    const formData = new FormData();
    formData.append("video", file);
    if (projectName) formData.append("projectName", projectName);
    return postForm("/properties/promo-video", formData);
  },
  getMailInbox: (payload) => post("/mail/inbox", payload),
  getMailMessage: (payload) => post("/mail/message", payload),
  sendMail: (payload) => post("/mail/send", payload),
};
