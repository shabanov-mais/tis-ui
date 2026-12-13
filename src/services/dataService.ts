// VERİ STRUKTURLARı

export interface Company {
  id: string;
  name: string;
  adminLogin: string;
  createdAt: string;
  logo?: string;
  userCount?: number;
  departmentCount?: number;
}

export interface Department {
  id: string;
  name: string;
  companyId: string;
  adminLogin?: string;
}

export interface User {
  id?: string;
  login: string;
  password: string;
  role: "SuperAdmin" | "Admin" | "DepartmentAdmin" | "Deputy" | "Employee";
  fullName: string;
  companyId?: string;
  departmentId?: string;
  fatherName?: string;
  rank?: string;
  isMilitaryRank?: boolean;
  rankHierarchyOrder?: number;
  position?: string;
}

// OXUMA
export const getCompanies = (): Company[] => {
  const data = localStorage.getItem("companies");
  return data ? JSON.parse(data) : [];
};

export const getDepartments = (companyId?: string): Department[] => {
  const data = localStorage.getItem("bolmeler");
  const all: Department[] = data ? JSON.parse(data) : [];
  return companyId ? all.filter((d) => d.companyId === companyId) : all;
};

export const getUsers = (companyId?: string): User[] => {
  const data = localStorage.getItem("users");
  const all: User[] = data ? JSON.parse(data) : [];
  return companyId ? all.filter((u) => u.companyId === companyId) : all;
};

export const getDepartmentUsers = (departmentId: string): User[] => {
  const data = localStorage.getItem("users");
  const all: User[] = data ? JSON.parse(data) : [];
  return all.filter((u) => u.departmentId === departmentId);
};

// YAZMA
export const saveCompanies = (companies: Company[]) => {
  localStorage.setItem("companies", JSON.stringify(companies));
};

export const saveDepartments = (departments: Department[]) => {
  localStorage.setItem("bolmeler", JSON.stringify(departments));
};

export const saveUsers = (users: User[]) => {
  localStorage.setItem("users", JSON.stringify(users));
};

// YOXLAMALAR
export const isSuperAdmin = (login: string): boolean => {
  return login === "Tural";
};

export const getCompanyByAdminLogin = (login: string): Company | undefined => {
  return getCompanies().find((c) => c.adminLogin === login);
};

export const getDepartmentByAdminLogin = (login: string): Department | undefined => {
  return getDepartments().find((d) => d.adminLogin === login);
};
