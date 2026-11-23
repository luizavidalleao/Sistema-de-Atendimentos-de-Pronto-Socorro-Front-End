import { listar } from './api.js';
import {
  correspondeBusca, criarLink, formatarData, iniciarTela, parametros,
  preencherOpcoesDePacientes, preencherTabela, protegerTextoHtml, selecionar
} from './comum.js';
import { atendimentoAtivo, criarEtiqueta } from './etapa-clinica.js';

function compararPorChegada(primeiro, segundo) {
  return Date.parse(primeiro.data_hora_chegada) - Date.parse(segundo.data_hora_chegada)
    || primeiro.id_atendimento - segundo.id_atendimento;
}

function mostrarIndicadores(ativos, atendimentos) {
  selecionar('#total-ativos').textContent = ativos.length;
  const indicadores = {
    TRIAGEM_PENDENTE: '#total-triagem',
    CONSULTA_PENDENTE: '#total-consulta',
    FINALIZADO: '#total-finalizados'
  };
  for (const [status, seletor] of Object.entries(indicadores)) {
    selecionar(seletor).textContent = atendimentos.filter(atendimento => atendimento.status === status).length;
  }
}

function mostrarTriagem(atendimento, cor) {
  if (cor) return criarEtiqueta(cor);

  const situacao = atendimentoAtivo(atendimento) ? 'Pendente' : 'Não registrada';
  return `<div class="triagem-celula">
    <span class="triagem-situacao triagem-pendente">${situacao}</span>
    <span class="triagem-sem-classificacao">Sem classificação</span>
  </div>`;
}

function montarLinha({ atendimento, nomePaciente, cor }, noPainel, filtroPaciente) {
  const id = atendimento.id_atendimento;
  const endereco = 'atendimento.html?id=' + id;
  const identificacao = ['#' + id, protegerTextoHtml(nomePaciente), formatarData(atendimento.data_hora_chegada)];
  const triagem = mostrarTriagem(atendimento, cor);
  const status = criarEtiqueta(atendimento.status);

  if (noPainel) {
    const continuar = criarLink(endereco, 'Continuar');
    const visualizar = criarLink(endereco + '&modo=visualizar', 'Visualizar', true);
    return [...identificacao, triagem, status, `<div class="acoes-atendimento">${continuar}${visualizar}</div>`];
  }

  const parametrosHistorico = new URLSearchParams({ origem: 'historico' });
  if (filtroPaciente) parametrosHistorico.set('paciente', filtroPaciente);
  const ver = criarLink(endereco + '&' + parametrosHistorico, 'Ver atendimento');
  return [...identificacao, formatarData(atendimento.data_hora_saida), triagem, status, ver];
}

function atualizarEnderecoDoHistorico(idPaciente) {
  const url = new URL(location.href);
  if (idPaciente) {
    url.searchParams.set('paciente', idPaciente);
  } else {
    url.searchParams.delete('paciente');
  }
  history.replaceState(null, '', url);
}

async function iniciarListaAtendimentos() {
  const [atendimentos, pacientes, triagens] = await Promise.all([
    listar('atendimentos'),
    listar('pacientes'),
    listar('triagens')
  ]);
  const campoPaciente = selecionar('#paciente_historico');
  const noPainel = Boolean(selecionar('.painel-layout'));

  // A fila começa pelo primeiro a chegar. O histórico mostra os mais recentes primeiro.
  const atendimentosDaLista = noPainel ? atendimentos.filter(atendimentoAtivo) : atendimentos;
  atendimentosDaLista.sort(compararPorChegada);
  if (noPainel) {
    mostrarIndicadores(atendimentosDaLista, atendimentos);
  } else {
    const idPaciente = parametros.get('paciente');
    if (idPaciente !== null && !pacientes.some(pessoa => pessoa.id_paciente === Number(idPaciente))) {
      throw new Error('Paciente não encontrado.');
    }
    preencherOpcoesDePacientes(campoPaciente, pacientes);
    campoPaciente.value = idPaciente === null ? '' : Number(idPaciente);
    atendimentosDaLista.reverse();
  }

  // Junta o nome e a classificação aos atendimentos antes de aplicar os filtros.
  const itens = atendimentosDaLista.map(atendimento => {
    const paciente = pacientes.find(pessoa => pessoa.id_paciente === atendimento.id_paciente);
    const triagem = triagens.find(registro => registro.id_atendimento === atendimento.id_atendimento);
    return { atendimento, nomePaciente: paciente?.nome_completo, cor: triagem?.classificacao_manchester };
  });

  function atualizarLista() {
    const idPaciente = Number(campoPaciente?.value);
    const busca = selecionar('#busca').value;
    const status = selecionar('#status').value;
    const classificacao = selecionar('#classificacao').value;

    const encontrados = itens.filter(({ atendimento, nomePaciente, cor }) => {
      const mesmoPaciente = !idPaciente || atendimento.id_paciente === idPaciente;
      const textoEncontrado = correspondeBusca([nomePaciente, '#' + atendimento.id_atendimento], busca);
      const mesmoStatus = !status || atendimento.status === status;
      const mesmaCor = !classificacao || cor === classificacao || (classificacao === 'SEM' && !cor);
      return mesmoPaciente && textoEncontrado && mesmoStatus && mesmaCor;
    });

    if (!noPainel) {
      atualizarEnderecoDoHistorico(idPaciente);
      selecionar('#contagem').textContent = encontrados.length + ' atendimento(s) encontrado(s)';
    }

    const mensagemVazia = noPainel && atendimentosDaLista.length === 0
      ? 'Nenhum atendimento ativo no momento.'
      : 'Nenhum registro encontrado para os filtros selecionados.';
    const linhas = encontrados.map(item => montarLinha(item, noPainel, idPaciente));
    preencherTabela(linhas, mensagemVazia);
  }

  selecionar('#filtros').addEventListener('input', atualizarLista);
  atualizarLista();
}

iniciarTela(iniciarListaAtendimentos);
