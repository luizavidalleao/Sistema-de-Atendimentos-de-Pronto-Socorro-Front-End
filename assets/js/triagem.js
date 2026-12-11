import { atualizar, cadastrar } from './api.js';
import { aoEnviarFormulario, idDaPagina, iniciarTela } from './comum.js';
import { atendimentoAtivo, carregarAtendimento, prepararFormularioClinico } from './etapa-clinica.js';

async function iniciarTriagem() {
  const id = idDaPagina();
  const dadosAtendimento = await carregarAtendimento(id);
  const { atendimento, triagem } = dadosAtendimento;
  const enderecoAtendimento = 'atendimento.html?id=' + id;
  if (!atendimentoAtivo(atendimento)) {
    location.replace(enderecoAtendimento);
    return;
  }

  prepararFormularioClinico(dadosAtendimento, triagem, 'triagem');
  aoEnviarFormulario(async dados => {
    // O formulário lê textos. O Back espera números nos sinais vitais.
    const sinaisVitais = ['pressao_sistolica', 'pressao_diastolica', 'temperatura', 'batimentos_cardiacos'];
    for (const campo of sinaisVitais) {
      dados[campo] = dados[campo] === '' ? null : Number(dados[campo]);
    }

    if (triagem) {
      await atualizar('triagens', triagem.id_triagem, dados);
    } else {
      await cadastrar('triagens', { id_atendimento: id, ...dados });
    }
    location.href = enderecoAtendimento + '&origem=triagem';
  });
}

iniciarTela(iniciarTriagem);
