<?php if ( ! defined('BASEPATH')) exit('No direct script access allowed');

class Atividades extends CI_Controller
{
	public function __construct()
	{
		parent::__construct();

		// JSON + CORS para consumo via React (dev server)
		header('Content-Type: application/json; charset=utf-8');
		header('Access-Control-Allow-Origin: *');
		header('Access-Control-Allow-Headers: Content-Type, Authorization');
		header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');

		// Preflight
		if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
			http_response_code(200);
			exit;
		}
	}

	private function respond($payload, $status = 200)
	{
		$this->output
			->set_status_header($status)
			->set_content_type('application/json', 'utf-8')
			->set_output(json_encode($payload));
	}

	private function readJsonBody()
	{
		$raw = file_get_contents('php://input');
		if ($raw === false || trim($raw) === '') {
			return [];
		}
		$decoded = json_decode($raw, true);
		return is_array($decoded) ? $decoded : [];
	}

	private function formatDateTime($value)
	{
		if ($value instanceof DateTimeInterface) {
			return $value->format('Y-m-d H:i:s');
		}
		return $value;
	}

	/**
	 * GET /atividades
	 * Lista atividades com dados do projeto (coluna projeto).
	 */
	public function index()
	{
		try {
			$page = isset($_GET['page']) ? (int) $_GET['page'] : 1;
			$pageSize = isset($_GET['pageSize']) ? (int) $_GET['pageSize'] : 10;
			if ($page < 1) $page = 1;
			if ($pageSize < 1) $pageSize = 10;
			if ($pageSize > 100) $pageSize = 100;

			$totalQb = $this->doctrine->em->createQueryBuilder();
			$total = (int) $totalQb
				->select('COUNT(a.id)')
				->from('Entity\\Atividade', 'a')
				->getQuery()
				->getSingleScalarResult();

			$totalPages = $pageSize > 0 ? (int) ceil($total / $pageSize) : 1;
			if ($totalPages < 1) $totalPages = 1;
			if ($page > $totalPages) $page = $totalPages;

			$qb = $this->doctrine->em->createQueryBuilder();
			$qb->select('a', 'p')
				->from('Entity\\Atividade', 'a')
				->leftJoin('a.idProjeto', 'p')
				->orderBy('a.dataCadastro', 'ASC')
				->setFirstResult(($page - 1) * $pageSize)
				->setMaxResults($pageSize);

			$atividades = $qb->getQuery()->getResult();

			$data = [];
			foreach ($atividades as $atividade) {
				$projeto = $atividade->getIdProjeto();
				$data[] = [
					'id' => (int) $atividade->getId(),
					'dataCadastro' => $this->formatDateTime($atividade->getDataCadastro()),
					'descricao' => $atividade->getDescricao(),
					'projeto' => $projeto ? $projeto->getDescricao() : null,
					'idProjeto' => $projeto ? (int) $projeto->getId() : null,
				];
			}

			return $this->respond([
				'ok' => true,
				'data' => [
					'items' => $data,
					'page' => $page,
					'pageSize' => $pageSize,
					'total' => $total,
					'totalPages' => $totalPages,
				]
			]);
		} catch (Exception $e) {
			return $this->respond(['ok' => false, 'error' => 'Falha ao listar atividades', 'details' => $e->getMessage()], 500);
		}
	}

	/**
	 * GET /atividades/{id}
	 * Busca pelo ID da atividade.
	 */
	public function show($id = null)
	{
		$id = (int) $id;
		if ($id <= 0) {
			return $this->respond(['ok' => false, 'error' => 'ID inválido'], 400);
		}

		$atividade = $this->doctrine->em->find('Entity\\Atividade', $id);
		if (!$atividade) {
			return $this->respond(['ok' => false, 'error' => 'Atividade não encontrada'], 404);
		}

		$projeto = $atividade->getIdProjeto();

		return $this->respond([
			'ok' => true,
			'data' => [
				'id' => (int) $atividade->getId(),
				'dataCadastro' => $this->formatDateTime($atividade->getDataCadastro()),
				'descricao' => $atividade->getDescricao(),
				'projeto' => $projeto ? $projeto->getDescricao() : null,
				'idProjeto' => $projeto ? (int) $projeto->getId() : null,
			]
		]);
	}

	/**
	 * POST /atividades
	 * Body: { "descricao": "...", "idProjeto": 1 }
	 */
	public function create()
	{
		$body = $this->readJsonBody();
		$descricao = isset($body['descricao']) ? trim($body['descricao']) : '';
		$idProjeto = isset($body['idProjeto']) ? (int) $body['idProjeto'] : 0;

		if ($descricao === '' || $idProjeto <= 0) {
			return $this->respond(['ok' => false, 'error' => 'Campos obrigatórios: descricao, idProjeto'], 400);
		}

		$projeto = $this->doctrine->em->find('Entity\\Projeto', $idProjeto);
		if (!$projeto) {
			return $this->respond(['ok' => false, 'error' => 'Projeto não encontrado'], 400);
		}

		try {
			$atividade = new Entity\Atividade;
			$atividade->setDescricao($descricao);
			$atividade->setIdProjeto($projeto);
			$atividade->setDataCadastro(new DateTime());

			$this->doctrine->em->persist($atividade);
			$this->doctrine->em->flush();

			return $this->respond([
				'ok' => true,
				'data' => [
					'id' => (int) $atividade->getId(),
					'dataCadastro' => $this->formatDateTime($atividade->getDataCadastro()),
					'descricao' => $atividade->getDescricao(),
					'projeto' => $projeto->getDescricao(),
					'idProjeto' => (int) $projeto->getId(),
				]
			], 201);
		} catch (Exception $e) {
			return $this->respond(['ok' => false, 'error' => 'Falha ao criar atividade', 'details' => $e->getMessage()], 500);
		}
	}

	/**
	 * PUT /atividades/{id}
	 * Body: { "descricao": "...", "idProjeto": 1 }
	 */
	public function update($id = null)
	{
		$id = (int) $id;
		if ($id <= 0) {
			return $this->respond(['ok' => false, 'error' => 'ID inválido'], 400);
		}

		$atividade = $this->doctrine->em->find('Entity\\Atividade', $id);
		if (!$atividade) {
			return $this->respond(['ok' => false, 'error' => 'Atividade não encontrada'], 404);
		}

		$body = $this->readJsonBody();

		$descricao = array_key_exists('descricao', $body) ? trim((string) $body['descricao']) : null;
		$idProjeto = array_key_exists('idProjeto', $body) ? (int) $body['idProjeto'] : null;

		if ($descricao !== null && $descricao === '') {
			return $this->respond(['ok' => false, 'error' => 'descricao não pode ser vazia'], 400);
		}

		$projeto = null;
		if ($idProjeto !== null) {
			if ($idProjeto <= 0) {
				return $this->respond(['ok' => false, 'error' => 'idProjeto inválido'], 400);
			}
			$projeto = $this->doctrine->em->find('Entity\\Projeto', $idProjeto);
			if (!$projeto) {
				return $this->respond(['ok' => false, 'error' => 'Projeto não encontrado'], 400);
			}
		}

		try {
			if ($descricao !== null) {
				$atividade->setDescricao($descricao);
			}
			if ($projeto !== null) {
				$atividade->setIdProjeto($projeto);
			}

			$this->doctrine->em->persist($atividade);
			$this->doctrine->em->flush();

			$projetoAtual = $atividade->getIdProjeto();

			return $this->respond([
				'ok' => true,
				'data' => [
					'id' => (int) $atividade->getId(),
					'dataCadastro' => $this->formatDateTime($atividade->getDataCadastro()),
					'descricao' => $atividade->getDescricao(),
					'projeto' => $projetoAtual ? $projetoAtual->getDescricao() : null,
					'idProjeto' => $projetoAtual ? (int) $projetoAtual->getId() : null,
				]
			]);
		} catch (Exception $e) {
			return $this->respond(['ok' => false, 'error' => 'Falha ao atualizar atividade', 'details' => $e->getMessage()], 500);
		}
	}

	/**
	 * DELETE /atividades/{id}
	 */
	public function delete($id = null)
	{
		$id = (int) $id;
		if ($id <= 0) {
			return $this->respond(['ok' => false, 'error' => 'ID inválido'], 400);
		}

		$atividade = $this->doctrine->em->find('Entity\\Atividade', $id);
		if (!$atividade) {
			return $this->respond(['ok' => false, 'error' => 'Atividade não encontrada'], 404);
		}

		try {
			$this->doctrine->em->remove($atividade);
			$this->doctrine->em->flush();
			return $this->respond(['ok' => true]);
		} catch (Exception $e) {
			return $this->respond(['ok' => false, 'error' => 'Falha ao excluir atividade', 'details' => $e->getMessage()], 500);
		}
	}
}

