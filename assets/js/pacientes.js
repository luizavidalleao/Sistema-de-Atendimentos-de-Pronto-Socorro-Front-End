import { listar } from './api.js';
import {
  correspondeBusca, criarLink, formatarData, iniciarTela,
  preencherTabela, protegerTextoHtml, selecionar
} from './comum.js';

function montarLinha(paciente) {
  const localizacao = [paciente.cidade, paciente.estado].filter(Boolean).join('/');
  const editar = criarLink('paciente-form.html?id=' + paciente.id_paciente, 'Editar', true);
  const historico = criarLink('atendimentos.html?paciente=' + paciente.id_paciente, 'Ver histórico', true);
  return [
    protegerTextoHtml(paciente.nome_completo),
    protegerTextoHtml(paciente.cpf || '—'),
    formatarData(paciente.data_nascimento),
    protegerTextoHtml(localizacao || '—'),
    `<div class="acoes-paciente">${editar}${historico}</div>`
  ];
}

async function iniciarListaPacientes() {
  const pacientes = await listar('pacientes');
  const busca = selecionar('#busca');

  function atualizarLista() {
    const encontrados = pacientes.filter(paciente => {
      return correspondeBusca([paciente.nome_completo, paciente.cpf, paciente.cidade], busca.value);
    });
    preencherTabela(encontrados.map(montarLinha));
  }

  busca.addEventListener('input', atualizarLista);
  atualizarLista();
}

iniciarTela(iniciarListaPacientes);
