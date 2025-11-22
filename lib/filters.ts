export type SelectOption = {
  value: string;
  label: string;
};

export const BRAZIL_STATE_OPTIONS: SelectOption[] = [
  { value: "AC", label: "Acre" },
  { value: "AL", label: "Alagoas" },
  { value: "AP", label: "Amapá" },
  { value: "AM", label: "Amazonas" },
  { value: "BA", label: "Bahia" },
  { value: "CE", label: "Ceará" },
  { value: "DF", label: "Distrito Federal" },
  { value: "ES", label: "Espírito Santo" },
  { value: "GO", label: "Goiás" },
  { value: "MA", label: "Maranhão" },
  { value: "MT", label: "Mato Grosso" },
  { value: "MS", label: "Mato Grosso do Sul" },
  { value: "MG", label: "Minas Gerais" },
  { value: "PA", label: "Pará" },
  { value: "PB", label: "Paraíba" },
  { value: "PR", label: "Paraná" },
  { value: "PE", label: "Pernambuco" },
  { value: "PI", label: "Piauí" },
  { value: "RJ", label: "Rio de Janeiro" },
  { value: "RN", label: "Rio Grande do Norte" },
  { value: "RS", label: "Rio Grande do Sul" },
  { value: "RO", label: "Rondônia" },
  { value: "RR", label: "Roraima" },
  { value: "SC", label: "Santa Catarina" },
  { value: "SP", label: "São Paulo" },
  { value: "SE", label: "Sergipe" },
  { value: "TO", label: "Tocantins" },
];

export const STATE_FILTER_OPTIONS: SelectOption[] = [
  { value: "all", label: "Todos os estados" },
  ...BRAZIL_STATE_OPTIONS,
];

export const LAW_STATUS_OPTIONS: SelectOption[] = [
  { value: "all", label: "Todos os status" },
  { value: "draft", label: "Rascunho" },
  { value: "discussion", label: "Em discussão" },
  { value: "approved", label: "Aprovado" },
  { value: "rejected", label: "Rejeitado" },
];

export const LAW_CATEGORY_OPTIONS: SelectOption[] = [
  { value: "all", label: "Todas as categorias" },
  { value: "health", label: "Saúde" },
  { value: "education", label: "Educação" },
  { value: "security", label: "Segurança" },
  { value: "environment", label: "Meio Ambiente" },
  { value: "economy", label: "Economia" },
  { value: "social", label: "Assistência Social" },
  { value: "infrastructure", label: "Infraestrutura" },
  { value: "technology", label: "Tecnologia" },
];

export type LawFilters = {
  search: string;
  state: string;
  category: string;
  status: string;
};

export const DEFAULT_LAW_FILTERS: LawFilters = {
  search: "",
  state: "all",
  category: "all",
  status: "all",
};

export const parseLawFilters = (params: URLSearchParams): LawFilters => ({
  search: params.get("search") ?? DEFAULT_LAW_FILTERS.search,
  state: params.get("state") ?? DEFAULT_LAW_FILTERS.state,
  category: params.get("category") ?? DEFAULT_LAW_FILTERS.category,
  status: params.get("status") ?? DEFAULT_LAW_FILTERS.status,
});

export const getStateLabel = (value?: string) =>
  BRAZIL_STATE_OPTIONS.find((state) => state.value === value)?.label ?? value;

export const getCategoryLabel = (value?: string) =>
  LAW_CATEGORY_OPTIONS.find((category) => category.value === value)?.label ??
  value;

export const getStatusLabel = (value?: string) =>
  LAW_STATUS_OPTIONS.find((status) => status.value === value)?.label ?? value;
