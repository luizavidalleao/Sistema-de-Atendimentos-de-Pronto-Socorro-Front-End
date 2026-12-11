// Navegação, formulários e elementos usados por mais de uma tela.
export const parametros = new URLSearchParams(location.search);

export function selecionar(seletor) {
  return document.querySelector(seletor);
}

export function idDaPagina() {
  const id = Number(parametros.get('id'));
  if (!Number.isInteger(id) || id < 1) {
    throw new Error('Selecione um registro na listagem.');
  }
  return id;
}

export function protegerTextoHtml(valor) {
  const entidades = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(valor ?? '').replace(/[&<>"']/g, caractere => entidades[caractere]);
}

export function formatarData(valor) {
  if (!valor) return '—';
  if (valor.length === 10) {
    const [ano, mes, dia] = valor.split('-');
    return `${dia}/${mes}/${ano}`;
  }
  return new Date(valor).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function criarLink(href, texto, secundario = false) {
  const classe = secundario ? 'btn btn-ghost btn-small' : 'btn btn-small';
  return `<a class="${classe}" href="${href}">${texto}</a>`;
}

function mostrarAviso(mensagem, erro = false) {
  const elemento = selecionar('#mensagem');
  elemento.textContent = mensagem;
  elemento.className = erro ? 'alert erro' : 'alert ok';
  elemento.hidden = false;
  elemento.focus();
}

export async function executarComAviso(acao) {
  try {
    await acao();
  } catch (erro) {
    mostrarAviso(erro.message, true);
  }
}

export function aoEnviarFormulario(salvar) {
  const formulario = selecionar('#form');
  const botao = formulario.querySelector('button[type="submit"]');
  let salvando = false;
  formulario.addEventListener('submit', async evento => {
    evento.preventDefault();
    if (salvando || botao.disabled) return;

    salvando = true;
    botao.disabled = true;
    await executarComAviso(async () => {
      const dados = {};
      for (const [nome, valor] of new FormData(formulario)) {
        dados[nome] = valor.trim();
      }
      await salvar(dados);
    });
    salvando = false;
    botao.disabled = false;
  });
}

export function navegarComAviso(url, mensagem) {
  sessionStorage.setItem('vihva.aviso', mensagem);
  location.href = url;
}

export function preencherFormulario(registro) {
  const campos = selecionar('#form').querySelectorAll('[name]');
  for (const campo of campos) {
    if (campo.type === 'radio') {
      campo.checked = campo.value === registro[campo.name];
    } else {
      campo.value = registro[campo.name] ?? '';
    }
  }
}

function normalizarTexto(valor) {
  return String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function correspondeBusca(valores, busca) {
  const termo = normalizarTexto(busca);
  return valores.some(valor => normalizarTexto(valor).includes(termo));
}

export function preencherTabela(linhas, mensagemVazia = 'Nenhum registro encontrado.') {
  const titulos = Array.from(document.querySelectorAll('#lista th'), coluna => coluna.textContent);
  const tabela = selecionar('#lista tbody');
  if (linhas.length === 0) {
    tabela.innerHTML = `<tr class="listagem-vazia" role="row"><td role="cell" colspan="${titulos.length}">${protegerTextoHtml(mensagemVazia)}</td></tr>`;
    return;
  }

  let conteudo = '';
  for (const linha of linhas) {
    conteudo += '<tr role="row">';
    for (const [indice, valor] of linha.entries()) {
      // O rótulo identifica a coluna no celular.
      conteudo += `<td role="cell">
        <span class="rotulo-celula" aria-hidden="true">${protegerTextoHtml(titulos[indice])}</span>
        <div>${valor}</div>
      </td>`;
    }
    conteudo += '</tr>';
  }
  tabela.innerHTML = conteudo;
}

export function preencherOpcoesDePacientes(campo, pacientes) {
  for (const paciente of pacientes) {
    campo.add(new Option(paciente.nome_completo, paciente.id_paciente));
  }
}

export function iniciarTela(iniciar) {
  abrirMenuNoCelular();
  return executarComAviso(async () => {
    await iniciar();
    const mensagem = sessionStorage.getItem('vihva.aviso');
    if (mensagem) {
      sessionStorage.removeItem('vihva.aviso');
      mostrarAviso(mensagem);
    }
  });
}

function abrirMenuNoCelular() {
  const botao = selecionar('.menu-toggle');
  botao.addEventListener('click', () => {
    const aberto = botao.getAttribute('aria-expanded') !== 'true';
    botao.setAttribute('aria-expanded', String(aberto));
    selecionar('#menu').classList.toggle('expandido', aberto);
  });
}
