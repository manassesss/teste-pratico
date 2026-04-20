export type Atividade = {
  id: number
  dataCadastro: string | null
  descricao: string | null
  projeto: string | null
  idProjeto: number | null
}

export type Paginated<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

type ApiOk<T> = { ok: true; data: T }
type ApiErr = { ok: false; error: string; details?: string }
type ApiRes<T> = ApiOk<T> | ApiErr

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '')

function assertBase() {
  if (!API_BASE) {
    throw new Error('VITE_API_BASE não configurado. Crie um .env com VITE_API_BASE=http://localhost:8001/index.php')
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  assertBase()

  const hasBody = init?.body !== undefined && init?.body !== null
  const headers = new Headers(init?.headers ?? undefined)
  // Evita preflight CORS desnecessário em GET/DELETE sem body
  if (hasBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  })

  const text = await res.text()
  const json = text ? (JSON.parse(text) as ApiRes<T>) : ({} as ApiRes<T>)

  if (!res.ok || (json as any).ok === false) {
    const err = json as ApiErr
    throw new Error(err.details ? `${err.error}: ${err.details}` : err.error || `HTTP ${res.status}`)
  }

  return (json as ApiOk<T>).data
}

export const api = {
  listAtividades: (params?: { page?: number; pageSize?: number }) => {
    const page = params?.page ?? 1
    const pageSize = params?.pageSize ?? 10
    const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
    return request<Paginated<Atividade>>(`/atividades?${qs.toString()}`)
  },
  getAtividade: (id: number) => request<Atividade>(`/atividades/${id}`),
  createAtividade: (payload: { descricao: string; idProjeto: number }) =>
    request<Atividade>('/atividades', { method: 'POST', body: JSON.stringify(payload) }),
  updateAtividade: (id: number, payload: { descricao?: string; idProjeto?: number }) =>
    request<Atividade>(`/atividades/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteAtividade: (id: number) => request<unknown>(`/atividades/${id}`, { method: 'DELETE' }),
}

