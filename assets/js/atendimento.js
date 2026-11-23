import { atualizar } from './api.js';
import {
  executarComAviso, formatarData, idDaPagina, iniciarTela,
  navegarComAviso, parametros, selecionar
} from './comum.js';
import { atendimentoAtivo, carregarAtendimento, criarEtiqueta, marcarEtapas, rotulos } from './etapa-clinica.js';

function preencherDados(seletor, registro) {
  for (const elemento of selecionar(seletor).querySelectorAll('[data-campo]')) {
    const campo = elemento.dataset.campo;
    const valor = registro[campo];
    if (campo === 'classificacao_manchester') {
      elemento.innerHTML = criarEtiqueta(valor);
    } else if (campo === 'data_nascimento') {
      elemento.textContent = formatarData(valor);
    } else {
      elemento.textContent = valor ?? '—';
    }
  }
}

function mostrarResumo(paciente, triagem, consulta) {
  preencherDados('#resumo-paciente', paciente);
  if (triagem) {
    selecionar('#triagem-vazia').hidden = true;
    selecionar('#resumo-triagem').hidden = false;
    preencherDados('#resumo-triagem', triagem);
    selecionar('#queixas-triagem').textContent = triagem.queixas?.trim() || 'Nenhuma queixa registrada.';
  }
  if (consulta) {
    selecionar('#consulta-vazia').hidden = true;
    selecionar('.resumo-consulta').hidden = false;
    selecionar('#observacoes-consulta').textContent = consulta.observacoes || 'Nenhum registro clínico informado.';
    selecionar('#medicamentos-consulta').textContent = consulta.medicamentos || 'Nenhum medicamento registrado.';
  }
  selecionar('#resumo-atendimento').hidden = false;
}

function mostrarConfirmacao(paciente, id, triagemConcluida) {
  selecionar('#titulo-pagina').textContent = triagemConcluida ? 'Triagem registrada' : 'Atendimento aberto';
  selecionar('#abertura-concluida').textContent = `${paciente.nome_completo} · Atendimento #${id}`;
  selecionar('#confirmacao-triagem').hidden = !triagemConcluida;
  selecionar('#confirmacao-abertura').hidden = triagemConcluida;
  selecionar('#confirmacao-etapa').hidden = false;

  const botao = selecionar('#iniciar-etapa');
  const etapa = triagemConcluida ? 'consulta' : 'triagem';
  botao.textContent = 'Iniciar ' + etapa;
  botao.href = etapa + '.html?id=' + id;
}

function mostrarProximaEtapa(id, temTriagem) {
  const etapa = temTriagem ? 'consulta' : 'triagem';
  selecionar('#titulo-proxima-etapa').textContent = 'Próxima etapa: ' + etapa;
  selecionar('#descricao-proxima-etapa').textContent = temTriagem
    ? 'A triagem já foi registrada. Continue com o registro da consulta.'
    : 'A chegada já foi registrada. Preencha os dados da triagem para continuar.';

  const botao = selecionar('#registrar-etapa');
  botao.textContent = 'Registrar ' + etapa;
  botao.href = etapa + '.html?id=' + id;
  botao.hidden = false;
  selecionar('#proxima-etapa').hidden = false;
}

function mostrarRevisao(id) {
  selecionar('#titulo-proxima-etapa').textContent = 'Confirme os dados do atendimento';
  selecionar('#descricao-proxima-etapa').textContent =
    'Revise a triagem e a consulta abaixo. Você pode editá-las antes de finalizar.';
  selecionar('#proxima-etapa').hidden = false;

  const botao = selecionar('#finalizar-atendimento');
  botao.hidden = false;
  botao.addEventListener('click', async () => {
    botao.disabled = true;
    await executarComAviso(async () => {
      await atualizar('atendimentos', id, { status: 'FINALIZADO' });
      navegarComAviso('atendimento.html?id=' + id, 'Atendimento finalizado. O registro está disponível no histórico.');
    });
    botao.disabled = false;
  });
}

function mostrarResumoSomenteLeitura(atendimento, ativo, visualizacao, retornoNoCartao) {
  let titulo = 'Consulta do histórico';
  if (visualizacao) {
    titulo = 'Resumo do atendimento';
  } else if (!ativo) {
    titulo = 'Atendimento ' + rotulos[atendimento.status].toLowerCase();
  }
  selecionar('#titulo-proxima-etapa').textContent = titulo;
  selecionar('#descricao-proxima-etapa').textContent = 'Visualização dos dados registrados neste atendimento.';
  selecionar('#retorno-resumo').hidden = !retornoNoCartao;
  selecionar('#proxima-etapa').hidden = false;
}

function prepararCancelamento(id) {
  const botao = selecionar('#cancelar-atendimento');
  const dialogo = selecionar('#confirmacao-cancelamento');
  botao.hidden = false;
  selecionar('#acoes-registros').hidden = false;

  botao.addEventListener('click', () => {
    // Fechar pelo Escape não deve reaproveitar uma confirmação anterior.
    dialogo.returnValue = '';
    dialogo.showModal();
  });

  dialogo.addEventListener('close', async () => {
    if (dialogo.returnValue !== 'confirmar') return;
    botao.disabled = true;
    await executarComAviso(async () => {
      await atualizar('atendimentos', id, { status: 'CANCELADO' });
      navegarComAviso('atendimento.html?id=' + id, 'Atendimento cancelado. O registro continua disponível no histórico.');
    });
    botao.disabled = false;
  });
}

async function iniciarDetalheAtendimento() {
  const id = idDaPagina();
  const dados = await carregarAtendimento(id);
  const { atendimento, paciente, triagem, consulta } = dados;
  const ativo = atendimentoAtivo(atendimento);
  if (!ativo) {
    const rotulo = atendimento.status === 'FINALIZADO' ? 'Finalizado' : 'Cancelado';
    const ultimaEtapa = document.querySelector('.fluxo-paciente li:last-child');
    ultimaEtapa.querySelector('.etapa-nome').textContent = rotulo;
    ultimaEtapa.querySelector('.etapa-curta').textContent = rotulo;
  }
  const origem = parametros.get('origem');
  const veioDoHistorico = origem === 'historico';
  const visualizacao = parametros.get('modo') === 'visualizar';
  const podeContinuar = ativo && !visualizacao && !veioDoHistorico;

  const confirmouAbertura = podeContinuar && !triagem && origem === 'abertura';
  const confirmouTriagem = podeContinuar && triagem && !consulta && origem === 'triagem';
  const mostrarConfirmacaoDaEtapa = confirmouAbertura || confirmouTriagem;
  marcarEtapas({ ...dados, destacar: podeContinuar && !mostrarConfirmacaoDaEtapa });
  if (mostrarConfirmacaoDaEtapa) {
    mostrarConfirmacao(paciente, id, confirmouTriagem);
    return;
  }

  selecionar('#titulo-pagina').textContent = paciente.nome_completo;
  const identificacao = selecionar('.identificacao-atendimento');
  identificacao.innerHTML = `Atendimento #${id} · ${criarEtiqueta(atendimento.status)}`;
  identificacao.hidden = false;

  const retornoNoCartao = (visualizacao || !ativo) && !veioDoHistorico;
  const retorno = selecionar('#retorno-cabecalho');
  retorno.hidden = retornoNoCartao || (podeContinuar && Boolean(consulta));
  if (veioDoHistorico) {
    retorno.textContent = 'Voltar ao histórico';
    const filtroPaciente = Number(parametros.get('paciente'));
    retorno.href = Number.isSafeInteger(filtroPaciente) && filtroPaciente > 0
      ? 'atendimentos.html?paciente=' + filtroPaciente
      : 'atendimentos.html';
  }

  if (podeContinuar) {
    if (consulta) {
      mostrarRevisao(id);
    } else {
      mostrarProximaEtapa(id, Boolean(triagem));
    }
    if (triagem) {
      const editar = selecionar('#editar-triagem');
      editar.href = 'triagem.html?id=' + id;
      editar.hidden = false;
    }
    if (consulta) {
      const editar = selecionar('#editar-consulta');
      editar.href = 'consulta.html?id=' + id;
      editar.hidden = false;
    }
    prepararCancelamento(id);
  } else {
    mostrarResumoSomenteLeitura(atendimento, ativo, visualizacao, retornoNoCartao);
  }

  mostrarResumo(paciente, triagem, consulta);
}

iniciarTela(iniciarDetalheAtendimento);
