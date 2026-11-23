import { atualizar, cadastrar, listar } from './api.js';
import {
  aoEnviarFormulario, idDaPagina, iniciarTela, navegarComAviso,
  parametros, preencherFormulario, selecionar
} from './comum.js';
import { marcarEtapas } from './etapa-clinica.js';

async function iniciarFormularioPaciente() {
  const editando = parametros.has('id');
  const pelaChegada = parametros.get('origem') === 'chegada';
  if (!editando && !pelaChegada) {
    location.replace('novo-atendimento.html');
    return;
  }

  const botaoSalvar = selecionar('#form button[type="submit"]');
  let idPaciente;
  if (editando) {
    idPaciente = idDaPagina();
    const pacientes = await listar('pacientes');
    const paciente = pacientes.find(pessoa => pessoa.id_paciente === idPaciente);
    if (!paciente) throw new Error('Paciente não encontrado. Volte à listagem.');

    selecionar('#titulo-pagina').textContent = 'Editar paciente';
    preencherFormulario(paciente);
  } else {
    selecionar('#orientacao-cadastro').hidden = false;
    selecionar('#cancelar').href = 'novo-atendimento.html';
    botaoSalvar.textContent = 'Salvar e continuar';
    marcarEtapas({ cadastro: false });
  }

  aoEnviarFormulario(async dados => {
    for (const campo of Object.keys(dados)) {
      // No cadastro, campo vazio é opcional. Na edição, null mantém o valor existente.
      if (dados[campo] === '') dados[campo] = null;
    }

    if (editando) {
      await atualizar('pacientes', idPaciente, dados);
      navegarComAviso('pacientes.html', 'Paciente salvo.');
    } else {
      const paciente = await cadastrar('pacientes', dados);
      navegarComAviso('novo-atendimento.html?paciente=' + paciente.id_paciente,
        'Paciente cadastrado. Agora abra o atendimento.');
    }
  });
  botaoSalvar.disabled = false;
}

iniciarTela(iniciarFormularioPaciente);
