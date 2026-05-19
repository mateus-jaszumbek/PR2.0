export interface IContentType {
  id: number;
  app_label: string;
  model: string;
  name: string;
}

export interface IPermission {
  id: number;
  name: string;
  codename: string;
  content_type: IContentType;
}

export interface IPermissionModule {
  id: number;
  code: string;
  name: string;
  permissions: IPermission[];
}
