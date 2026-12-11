import { buscar, listar } from './api.js';
import { preencherFormulario, selecionar } from './comum.js';

export const rotulos = {
  TRIAGEM_PENDENTE: 'Triagem pendente',
  CONSULTA_PENDENTE: 'Consulta pendente',
  FINALIZADO: 'Finalizado',
  CANCELADO: 'Cancelado',
  VERMELHO: 'Vermelho',
  LARANJA: 'Laranja',
  AMARELO: 'Amarelo',
  VERDE: 'Verde',
  AZUL: 'Azul'
};

export function atendimentoAtivo(atendimento) {
  return atendimento.status === 'TRIAGEM_PENDENTE' || atendimento.status === 'CONSULTA_PENDENTE';
}

export function criarEtiqueta(valor) {
  if (!Object.hasOwn(rotulos, valor)) return '<span class="badge badge-status">Sem triagem</span>';
  const classificacoes = ['VERMELHO', 'LARANJA', 'AMARELO', 'VERDE', 'AZUL'];
  const classe = classificacoes.includes(valor) ? valor.toLowerCase() : 'badge-status';
  return `<span class="badge ${classe}">${rotulos[valor]}</span>`;
}

export async function carregarAtendimento(id) {
  const [atendimento, pacientes, triagens, consultas] = await Promise.all([
    buscar('atendimentos', id),
    listar('pacientes'),
    listar('triagens'),
    listar('consultas')
  ]);

  const paciente = pacientes.find(pessoa => pessoa.id_paciente === atendimento.id_paciente);
  const triagem = triagens.find(registro => registro.id_atendimento === id);
  const consulta = consultas.find(registro => registro.id_atendimento === id);
  return { atendimento, paciente, triagem, consulta };
}

const INDICE_ETAPAS = { triagem: 2, consulta: 3 };

export function marcarEtapas({
  atendimento, triagem, consulta, cadastro = true, destacar = true, etapaDoFormulario
} = {}) {
  const encerrado = Boolean(atendimento && !atendimentoAtivo(atendimento));
  const concluidas = [cadastro, Boolean(atendimento), Boolean(triagem), Boolean(consulta), encerrado];
  let indiceAtual = -1;
  if (destacar && !encerrado) {
    indiceAtual = etapaDoFormulario ? INDICE_ETAPAS[etapaDoFormulario] : concluidas.indexOf(false);
  }

  document.querySelectorAll('.fluxo-paciente li').forEach((etapa, indice) => {
    const etapaAtual = indice === indiceAtual;
    etapa.classList.toggle('concluida', concluidas[indice] && !etapaAtual);
    etapa.classList.toggle('atual', etapaAtual);
    if (etapaAtual) {
      etapa.setAttribute('aria-current', 'step');
    } else {
      etapa.removeAttribute('aria-current');
    }
  });
}

export function prepararFormularioClinico(dados, registro, etapaDoFormulario) {
  const { atendimento, paciente } = dados;
  const id = atendimento.id_atendimento;
  selecionar('.contexto-paciente').textContent = `${paciente.nome_completo} · Atendimento #${id}`;
  selecionar('#cancelar').href = 'atendimento.html?id=' + id;
  marcarEtapas({ ...dados, etapaDoFormulario });
  preencherFormulario(registro || {});
  selecionar('#form button[type="submit"]').disabled = false;
}
