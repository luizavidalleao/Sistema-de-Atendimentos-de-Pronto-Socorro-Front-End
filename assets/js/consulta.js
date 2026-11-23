import { atualizar, cadastrar } from './api.js';
import { aoEnviarFormulario, idDaPagina, iniciarTela, navegarComAviso } from './comum.js';
import { atendimentoAtivo, carregarAtendimento, prepararFormularioClinico } from './etapa-clinica.js';

async function iniciarConsulta() {
  const id = idDaPagina();
  const dadosAtendimento = await carregarAtendimento(id);
  const { atendimento, triagem, consulta } = dadosAtendimento;
  const enderecoAtendimento = 'atendimento.html?id=' + id;
  if (!atendimentoAtivo(atendimento) || !triagem) {
    location.replace(enderecoAtendimento);
    return;
  }

  prepararFormularioClinico(dadosAtendimento, consulta, 'consulta');
  aoEnviarFormulario(async dados => {
    const observacoes = dados.observacoes || null;
    const medicamentos = dados.medicamentos || null;
    if (consulta) {
      await atualizar('consultas', consulta.id_consulta, { observacoes, medicamentos });
    } else {
      await cadastrar('consultas', { id_atendimento: id, observacoes, medicamentos });
    }
    navegarComAviso(enderecoAtendimento, 'Consulta salva. Revise os dados antes de finalizar o atendimento.');
  });
}

iniciarTela(iniciarConsulta);
