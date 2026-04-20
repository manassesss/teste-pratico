# Teste Prático — PHP (CodeIgniter + Doctrine) e React

Este repositório contém:
- **Backend** em PHP (CodeIgniter) com Doctrine, expondo **API JSON** de Atividades.
- **Frontend** em React (Vite) consumindo a API e implementando CRUD + busca por ID + paginação.

## Requisitos

- **PHP** 8.x (recomendado 8.1+ / 8.2)
- **MySQL/MariaDB**
- **Node.js** 20.x
- **npm**

## Banco de dados

1. Crie um banco no MySQL (por padrão o projeto usa `teste_pratico`).
2. Importe o arquivo `banco.sql`.
3. Confira/ajuste as credenciais em:
   - `application/config/database.php`

## Backend (API)

### Subir o backend (opção A — PHP built-in server)

No diretório raiz do projeto:

```bash
php -S localhost:8001 -t "C:\xampp\htdocs\teste-pratico"
```

### Subir o backend (opção B — XAMPP/Apache)

- Coloque o projeto dentro do `htdocs` (ex: `C:\xampp\htdocs\teste-pratico`)
- Suba o Apache no XAMPP
- Acesse a aplicação via `http://localhost/teste-pratico/`

> Observação: as rotas abaixo usam `index.php` (ex.: `.../index.php/atividades`).

### Popular dados

Após subir o backend e importar o SQL, acesse:

- `http://localhost:8001/index.php/principal/povoar`

Isso cria um projeto e algumas atividades (seed para teste).

### Endpoints principais

- **Listar atividades (paginado)**  
  `GET http://localhost:8001/index.php/atividades?page=1&pageSize=10`

- **Buscar atividade por ID**  
  `GET http://localhost:8001/index.php/atividades/{id}`

- **Criar atividade**  
  `POST http://localhost:8001/index.php/atividades`  
  Body JSON:

```json
{ "descricao": "Minha atividade", "idProjeto": 1 }
```

- **Atualizar atividade**  
  `PUT http://localhost:8001/index.php/atividades/{id}`  
  Body JSON:

```json
{ "descricao": "Atividade editada", "idProjeto": 1 }
```

- **Excluir atividade**  
  `DELETE http://localhost:8001/index.php/atividades/{id}`

## Frontend (React)

O frontend está na pasta `frontend/`.

### Configurar URL da API

Crie/edite o arquivo:
- `frontend/.env`

Exemplo:

```env
VITE_API_BASE=http://localhost:8001/index.php
```

### Instalar e rodar

```bash
cd frontend
npm install
npm run dev
```

Abra no navegador a URL exibida no terminal (por padrão `http://localhost:5173/`).

## Notas

- A API do backend retorna **sempre JSON**.
- A rota `/principal/povoar` deve ser chamada pelo menos uma vez para criar dados de exemplo.

