export interface UserSession {
  loginId: string;
  userId: string;
  roleCode: string;
  roleName: string;
  name: string;
  email: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  referenceId?: string;
  referenceName?: string;
  isMarked: "Yes" | "No";
  createdOn: string;
}
