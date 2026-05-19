interface IBaseGeo {
  id: number;
  name: string;
}

export interface IRegion extends IBaseGeo {
  code: string;
  country: number;
}

export interface IState extends IBaseGeo {
  code: string;
  region: IRegion;
}

export interface ICity extends IBaseGeo {
  state: number;
}

export type ViaCepResponse = ViaCepError | ViaCepSuccess;

type ViaCepError = { erro: boolean };

type ViaCepSuccess = {
  cep: string;
  logradouro: string;
  complemento: string;
  unidade: string;
  bairro: string;
  localidade: string;
  uf: string;
  estado: string;
  regiao: string;
  ibge: string;
  gia: string;
  ddd: string;
  siafi: string;
};
