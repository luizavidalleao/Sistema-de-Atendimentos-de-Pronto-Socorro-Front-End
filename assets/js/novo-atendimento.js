import { cadastrar, listar } from './api.js';
import {
  aoEnviarFormulario, criarLink, formatarData, iniciarTela, parametros,
  preencherOpcoesDePacientes, protegerTextoHtml, selecionar
} from './comum.js';
import { atendimentoAtivo, marcarEtapas } from './etapa-clinica.js';

function mostrarPaciente(paciente) {
  const resumo = selecionar('#resumo-abertura');
  resumo.innerHTML = '';
  if (!paciente) return;

  const nome = protegerTextoHtml(paciente.nome_completo);
  const nascimento = formatarData(paciente.data_nascimento);
  const cpf = protegerTextoHtml(paciente.cpf || 'Não informado');
  resumo.innerHTML = `
    <div class="paciente-selecionado">
      <span class="muted">Paciente selecionado</span>
      <h2>${nome}</h2>
      <p class="muted">Nascimento: ${nascimento} · CPF: ${cpf}</p>
    </div>`;
}

function avisarSobreAtendimentos(atendimentos) {
  const aviso = selecionar('#avisos-paciente');
  aviso.innerHTML = '';
  if (atendimentos.length === 0) return;

  const links = atendimentos.map(atendimento => {
    const id = atendimento.id_atendimento;
    return criarLink('atendimento.html?id=' + id, 'Continuar atendimento #' + id, true);
  });
  aviso.innerHTML = `
    <section class="card">
      <h2>Este paciente já possui atendimento ativo</h2>
      <p class="muted">Confira o registro existente antes de abrir outro atendimento.</p>
      <div class="actions aviso-abertura-acoes">${links.join('')}</div>
    </section>`;
}

async function iniciarNovoAtendimento() {
  const [pacientes, atendimentos] = await Promise.all([listar('pacientes'), listar('atendimentos')]);
  const idInicial = parametros.get('paciente');
  if (idInicial !== null && !pacientes.some(pessoa => pessoa.id_paciente === Number(idInicial))) {
    throw new Error('Paciente não encontrado.');
  }

  const campoPaciente = selecionar('#id_paciente');
  const botaoAbrir = selecionar('#form button[type="submit"]');
  const semPacientes = pacientes.length === 0;
  preencherOpcoesDePacientes(campoPaciente, pacientes);
  campoPaciente.value = idInicial === null ? '' : Number(idInicial);
  campoPaciente.closest('.field').hidden = semPacientes;
  campoPaciente.disabled = semPacientes;
  selecionar('.abertura-vazia').hidden = !semPacientes;

  function atualizarPaciente() {
    const idPaciente = Number(campoPaciente.value);
    const paciente = pacientes.find(pessoa => pessoa.id_paciente === idPaciente);
    const temPaciente = Boolean(paciente);
    botaoAbrir.disabled = !temPaciente;
    selecionar('.abertura-opcoes').classList.toggle('com-paciente', temPaciente);
    selecionar('#cadastro-alternativo').hidden = temPaciente;

    const ativos = atendimentos.filter(atendimento => {
      return atendimento.id_paciente === idPaciente && atendimentoAtivo(atendimento);
    });
    mostrarPaciente(paciente);
    avisarSobreAtendimentos(ativos);
    marcarEtapas({ cadastro: temPaciente });
  }

  campoPaciente.addEventListener('change', atualizarPaciente);
  atualizarPaciente();
  aoEnviarFormulario(async dados => {
    const atendimento = await cadastrar('atendimentos', { id_paciente: Number(dados.id_paciente) });
    location.href = 'atendimento.html?id=' + atendimento.id_atendimento + '&origem=abertura';
  });
}

iniciarTela(iniciarNovoAtendimento);
