import { useEffect, useMemo, useState } from 'react'
import { api, type Atividade } from './api'

type FormState = {
  id?: number
  descricao: string
  idProjeto: string
}

export default function App() {
  const [rows, setRows] = useState<Atividade[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [searchId, setSearchId] = useState('')
  const [searchResult, setSearchResult] = useState<Atividade | null>(null)

  const [form, setForm] = useState<FormState>({ descricao: '', idProjeto: '' })

  const isEditing = useMemo(() => typeof form.id === 'number', [form.id])

  async function refresh() {
    setLoading(true)
    setError(null)
    try {
      const res = await api.listAtividades({ page, pageSize })
      setRows(res.items)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
      setHasLoadedOnce(true)
    }
  }

  useEffect(() => {
    refresh()
  }, [page, pageSize])

  const isPageLoading = loading && !hasLoadedOnce
  const isListLoading = loading && hasLoadedOnce

  async function onSearch() {
    setError(null)
    setSearchResult(null)
    const id = Number(searchId)
    if (!Number.isFinite(id) || id <= 0) {
      setError('Informe um ID válido para buscar.')
      return
    }
    try {
      setSearchResult(await api.getAtividade(id))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const descricao = form.descricao.trim()
    const idProjeto = Number(form.idProjeto)

    if (!descricao) {
      setError('Descrição é obrigatória.')
      return
    }
    if (!Number.isFinite(idProjeto) || idProjeto <= 0) {
      setError('ID do projeto é obrigatório.')
      return
    }

    try {
      if (isEditing && form.id) {
        await api.updateAtividade(form.id, { descricao, idProjeto })
      } else {
        await api.createAtividade({ descricao, idProjeto })
      }
      setForm({ descricao: '', idProjeto: '' })
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  function onEdit(row: Atividade) {
    setForm({
      id: row.id,
      descricao: row.descricao ?? '',
      idProjeto: row.idProjeto ? String(row.idProjeto) : '',
    })
  }

  async function onDelete(id: number) {
    setError(null)
    const ok = confirm(`Excluir atividade ${id}?`)
    if (!ok) return
    try {
      await api.deleteAtividade(id)
      if (searchResult?.id === id) setSearchResult(null)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="page">
      {isPageLoading ? (
        <div className="overlay" aria-busy="true" aria-live="polite">
          <div className="spinnerCard">
            <div className="spinner" />
            <div>
              <div className="spinnerTitle">Carregando…</div>
              <div className="muted">Buscando atividades no backend</div>
            </div>
          </div>
        </div>
      ) : null}

      <header className="header">
        <div>
          <h1>Atividades</h1>
        </div>
        <button className="btn" onClick={refresh} disabled={loading}>
          Atualizar
        </button>
      </header>

      {error ? (
        <div className="alert" role="alert">
          {error}
        </div>
      ) : null}

      <section className="grid">
        <div className="card">
          <h2>Buscar por ID</h2>
          <div className="row">
            <input
              className="input"
              placeholder="ID da atividade"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              inputMode="numeric"
            />
            <button className="btn primary" onClick={onSearch}>
              Buscar
            </button>
          </div>
          {searchResult ? (
            <div className="result">
              <div className="resultTitle">Resultado</div>
              <div className="resultGrid">
                <div>
                  <div className="muted">ID</div>
                  <div>{searchResult.id}</div>
                </div>
                <div>
                  <div className="muted">Projeto</div>
                  <div>{searchResult.projeto ?? '-'}</div>
                </div>
                <div>
                  <div className="muted">Descrição</div>
                  <div>{searchResult.descricao ?? '-'}</div>
                </div>
                <div>
                  <div className="muted">Data cadastro</div>
                  <div>{searchResult.dataCadastro ?? '-'}</div>
                </div>
              </div>
              <div className="row">
                <button className="btn" onClick={() => onEdit(searchResult)}>
                  Editar
                </button>
                <button className="btn danger" onClick={() => onDelete(searchResult.id)}>
                  Excluir
                </button>
              </div>
            </div>
          ) : (
            <div className="muted">Informe um ID e clique em buscar.</div>
          )}
        </div>

        <div className="card">
          <h2>{isEditing ? `Editar atividade #${form.id}` : 'Cadastrar atividade'}</h2>
          <form onSubmit={onSubmit} className="stack">
            <label className="label">
              <span>Descrição</span>
              <input
                className="input"
                value={form.descricao}
                onChange={(e) => setForm((s) => ({ ...s, descricao: e.target.value }))}
                placeholder="Ex: Revisar requisitos"
              />
            </label>
            <label className="label">
              <span>ID do projeto</span>
              <input
                className="input"
                value={form.idProjeto}
                onChange={(e) => setForm((s) => ({ ...s, idProjeto: e.target.value }))}
                placeholder="Ex: 1"
                inputMode="numeric"
              />
            </label>
            <div className="row">
              <button className="btn primary" type="submit">
                {isEditing ? 'Salvar alterações' : 'Cadastrar'}
              </button>
              {isEditing ? (
                <button
                  className="btn"
                  type="button"
                  onClick={() => setForm({ descricao: '', idProjeto: '' })}
                >
                  Cancelar
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </section>

      <section className="card">
        <h2>Listagem</h2>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <div className="muted">
            Total: {total} • Página {page} de {totalPages}
          </div>
          <div className="row">
            <span className="muted">Itens/página</span>
            <select
              className="input"
              value={pageSize}
              onChange={(e) => {
                setPage(1)
                setPageSize(Number(e.target.value))
              }}
            >
              {[5, 10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <button className="btn" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)}>
              Anterior
            </button>
            <button
              className="btn"
              disabled={loading || page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Próxima
            </button>
          </div>
        </div>
        <div className="tableWrap tableWrapLoading">
          {isListLoading ? (
            <div className="tableOverlay" aria-busy="true" aria-live="polite">
              <div className="spinner" />
              <div className="muted">Carregando listagem…</div>
            </div>
          ) : null}
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 90 }}>ID</th>
                <th>Projeto</th>
                <th>Descrição</th>
                <th style={{ width: 190 }}>Data</th>
                <th style={{ width: 200 }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.projeto ?? '-'}</td>
                  <td>{r.descricao ?? '-'}</td>
                  <td>{r.dataCadastro ?? '-'}</td>
                  <td>
                    <div className="row">
                      <button className="btn" onClick={() => onEdit(r)}>
                        Editar
                      </button>
                      <button className="btn danger" onClick={() => onDelete(r.id)}>
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && !loading ? (
                <tr>
                  <td colSpan={5} className="muted">
                    Nenhuma atividade encontrada.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

