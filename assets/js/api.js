// Este arquivo reúne as chamadas que as telas fazem ao Back.
async function requisitar(caminho, opcoes) {
  let resposta;
  try {
    resposta = await fetch('/api/' + caminho, opcoes);
  } catch {
    throw new Error('Não foi possível acessar o servidor. Confira se o backend está rodando.');
  }

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || dados === null) {
    throw new Error(dados?.mensagem || 'Não foi possível concluir a operação.');
  }
  return dados;
}

export function listar(recurso) {
  return requisitar(recurso);
}

export function buscar(recurso, id) {
  return requisitar(`${recurso}/${id}`);
}

export function cadastrar(recurso, dados) {
  return enviar(recurso, 'POST', dados);
}

export function atualizar(recurso, id, dados) {
  return enviar(`${recurso}/${id}`, 'PATCH', dados);
}

function enviar(caminho, metodo, dados) {
  return requisitar(caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados)
  });
}
