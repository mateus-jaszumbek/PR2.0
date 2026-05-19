export interface ICompanyPartnerContact {
  id?: number;
  name: string;
  email: string;
  phone: string;
  has_analysis_partnerships: boolean;
  creator?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ICompanyPartner {
  id: number;
  name: string;
  cnpj: string;
  cpf: string;
  email: string;
  phone: string;
  alternative_phone: string;
  website_url: string;
  address: string;
  zipcode: string;
  city: string;
  state: string;
  country: string;
  partnership_type: string;
  is_active: boolean;
  contacts: ICompanyPartnerContact[];
}

export interface ICreateCompanyPartner {
  name: string;
  cnpj: string;
  cpf: string;
  email: string;
  phone: string;
  alternative_phone: string;
  website_url: string;
  address: string;
  zipcode: string;
  city: string;
  state: string;
  country: string;
  partnership_type: string;
  is_active: boolean;
}
