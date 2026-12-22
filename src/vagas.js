import { supabase } from './supabase.js'

export async function abrirGestaoVagas(voltarPainel, usuarioId) {
  const app = document.querySelector('#app')

  if (!app) {
    console.error('Elemento #app não encontrado.')
    return
  }

  app.innerHTML = `
    <main class="painel-container">
      <header class="painel-header">
        <img src="/logo-posto-ouro.png" alt="Posto Ouro">
        <div>
          <span>PORTAL DE CARREIRAS</span>
          <h1>Gestão de vagas</h1>
          <p>Gerencie as oportunidades do Posto Ouro.</p>
        </div>
        <button id="voltar-painel-vagas" class="button button-primary">
          Voltar ao painel
        </button>
      </header>

      <section class="painel-conteudo">
        <h2>Cadastrar oportunidade</h2>
        <p>Preencha as informações para divulgar uma nova vaga.</p>

        <form id="form-vaga" class="form-vaga">
          <label>Título da vaga *</label>
          <input name="titulo" required maxlength="150"
            placeholder="Ex.: Frentista">

          <label>Descrição da vaga *</label>
          <textarea name="descricao" required rows="4"
            placeholder="Descreva as atividades da função..."></textarea>

          <label>Requisitos</label>
          <textarea name="requisitos" rows="4"
            placeholder="Informe os requisitos necessários..."></textarea>

          <label>Localidade</label>
          <input name="localidade" placeholder="Ex.: Maceió - AL">

          <label>Tipo de contrato</label>
          <select name="tipo_contrato">
            <option value="">Selecione</option>
            <option value="CLT">CLT</option>
            <option value="Temporário">Temporário</option>
            <option value="Estágio">Estágio</option>
            <option value="Jovem Aprendiz">Jovem Aprendiz</option>
            <option value="Outro">Outro</option>
          </select>

          <label>Quantidade de vagas *</label>
          <input name="quantidade" type="number" min="1"
            value="1" required>

          <button type="submit" class="button button-primary">
            Cadastrar vaga
          </button>

          <button type="button" id="cancelar-edicao-vaga"
            class="button button-secondary" hidden>
            Cancelar edição
          </button>
        </form>

        <h2 style="margin-top:40px">Oportunidades cadastradas</h2>
        <div id="lista-vagas">Carregando vagas...</div>
      </section>
    </main>
  `

  document.querySelector('#voltar-painel-vagas')
    .addEventListener('click', voltarPainel)

  const formulario = document.querySelector('#form-vaga')
  const lista = document.querySelector('#lista-vagas')
  const cancelar = document.querySelector('#cancelar-edicao-vaga')

  let vagaEditando = null

  async function carregarVagas() {
    lista.textContent = 'Carregando vagas...'

    const { data, error } = await supabase
      .from('vagas')
      .select('*')
      .order('criado_em', { ascending: false })

    if (error) {
      console.error('Erro ao carregar vagas:', error)
      lista.textContent = 'Não foi possível carregar as vagas.'
      return
    }

    if (!data || data.length === 0) {
      lista.innerHTML = '<p>Nenhuma vaga cadastrada ainda.</p>'
      return
    }

    lista.innerHTML = data.map(vaga => `
      <article class="vaga-admin-card">
        <div class="vaga-admin-topo">
          <div>
            <span class="vaga-admin-categoria">OPORTUNIDADE</span>
            <h3>${escapar(vaga.titulo)}</h3>
          </div>

          <span class="vaga-status-admin ${vaga.ativo ? 'aberta' : 'encerrada'}">
            ${vaga.ativo ? 'Aberta' : 'Encerrada'}
          </span>
        </div>

        <p class="vaga-admin-descricao">
          ${escapar(vaga.descricao)}
        </p>

        <div class="vaga-admin-detalhes">
          <div>
            <span>Localidade</span>
            <strong>${escapar(vaga.localidade || 'Não informada')}</strong>
          </div>

          <div>
            <span>Tipo de contrato</span>
            <strong>${escapar(vaga.tipo_contrato || 'Não informado')}</strong>
          </div>

          <div>
            <span>Quantidade</span>
            <strong>${vaga.quantidade} vaga(s)</strong>
          </div>
        </div>

        <div class="vaga-admin-requisitos">
          <strong>Requisitos</strong>
          <p>${escapar(vaga.requisitos || 'Não informado')}</p>
        </div>

        <div class="vaga-admin-acoes">
          <button class="button button-primary editar-vaga"
            data-id="${escapar(vaga.id)}">
            Editar oportunidade
          </button>

          <button class="button ${vaga.ativo ? 'button-secondary' : 'button-primary'} alternar-vaga"
            data-id="${escapar(vaga.id)}"
            data-ativo="${vaga.ativo}">
            ${vaga.ativo ? 'Encerrar oportunidade' : 'Reabrir oportunidade'}
          </button>
        </div>
      </article>
    `).join('')

    lista.querySelectorAll('.editar-vaga').forEach(botao => {
      botao.addEventListener('click', () => {
        const vaga = data.find(item => item.id === botao.dataset.id)
        if (!vaga) return

        vagaEditando = vaga.id

        formulario.elements.titulo.value = vaga.titulo
        formulario.elements.descricao.value = vaga.descricao
        formulario.elements.requisitos.value = vaga.requisitos || ''
        formulario.elements.localidade.value = vaga.localidade || ''
        formulario.elements.tipo_contrato.value = vaga.tipo_contrato || ''
        formulario.elements.quantidade.value = vaga.quantidade

        formulario.querySelector('button[type="submit"]').textContent =
          'Salvar alterações'

        cancelar.hidden = false

        window.scrollTo({ top: 0, behavior: 'smooth' })
      })
    })

    lista.querySelectorAll('.alternar-vaga').forEach(botao => {
      botao.addEventListener('click', async () => {
        const vaga = data.find(item => item.id === botao.dataset.id)
        if (!vaga) return

        const novaSituacao = !vaga.ativo

        const confirmar = window.confirm(
          novaSituacao
            ? 'Deseja reabrir esta vaga?'
            : 'Deseja encerrar esta vaga?'
        )

        if (!confirmar) return

        botao.disabled = true

        const { error } = await supabase
          .from('vagas')
          .update({
            ativo: novaSituacao,
            atualizado_em: new Date().toISOString()
          })
          .eq('id', vaga.id)

        if (error) {
          console.error(error)
          alert('Não foi possível alterar a situação da vaga.')
          botao.disabled = false
          return
        }

        alert('Situação da vaga atualizada! 💚')
        await carregarVagas()
      })
    })
  }

  formulario.addEventListener('submit', async event => {
    event.preventDefault()

    const dados = new FormData(formulario)

    const vaga = {
      titulo: dados.get('titulo').trim(),
      descricao: dados.get('descricao').trim(),
      requisitos: dados.get('requisitos').trim(),
      localidade: dados.get('localidade').trim(),
      tipo_contrato: dados.get('tipo_contrato'),
      quantidade: Number(dados.get('quantidade')),
      atualizado_em: new Date().toISOString()
    }

    if (!vaga.titulo || !vaga.descricao || vaga.quantidade < 1) {
      alert('Confira os campos obrigatórios.')
      return
    }

    const botao = formulario.querySelector('button[type="submit"]')
    botao.disabled = true

    let resultado

    if (vagaEditando) {
      resultado = await supabase
        .from('vagas')
        .update(vaga)
        .eq('id', vagaEditando)
    } else {
      resultado = await supabase
        .from('vagas')
        .insert({
          ...vaga,
          criado_por: usuarioId
        })
    }

    botao.disabled = false

    if (resultado.error) {
      console.error(resultado.error)
      alert('Não foi possível salvar a vaga.')
      return
    }

    alert(vagaEditando
      ? 'Vaga atualizada com sucesso! 💚'
      : 'Vaga cadastrada com sucesso! 💚'
    )

    limparFormulario()
    await carregarVagas()
  })

  function limparFormulario() {
    formulario.reset()
    formulario.elements.quantidade.value = 1
    vagaEditando = null

    formulario.querySelector('button[type="submit"]').textContent =
      'Cadastrar vaga'

    cancelar.hidden = true
  }

  cancelar.addEventListener('click', limparFormulario)

  await carregarVagas()
}

function escapar(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[caractere])
}