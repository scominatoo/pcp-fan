import { useQuery } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import type { PaginatedResponse } from '../api/types';

/** Estado padrão de listagem com busca + paginação (só aplica a busca no submit). */
export function useBuscaPaginada<T>(
  chave: string,
  buscar: (p: { page: number; limit: number; search?: string }) => Promise<PaginatedResponse<T>>,
  limit = 20,
) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [busca, setBusca] = useState('');
  const query = useQuery({
    queryKey: [chave, page, busca],
    queryFn: () => buscar({ page, limit, search: busca || undefined }),
  });
  function aplicarBusca(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setBusca(search.trim());
  }
  return { page, setPage, search, setSearch, aplicarBusca, ...query };
}
