export interface IRole {
  role: string;
  username: string;
  email?: string;
  password: string;
  passwordChangedAt?: Date;
  status: boolean;
  permissions: string[]; // menu keys, e.g. ['career', 'contact']
  isSuperAdmin: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
