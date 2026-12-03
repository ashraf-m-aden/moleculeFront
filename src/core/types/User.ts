export interface UserLoad {
  _id: string;
  login: string;
  name: string;
  roles: string[];
  siteId: string | null;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}
