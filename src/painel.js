import { supabase } from './supabase.js'
import { abrirGestaoVagas } from './vagas.js'

export async function abrirPainel() {
  const { data: sessao } = await supabase.auth.getSession()

  if (!sessao.session) {
    await supabase.auth.signOut()
    window.location.reload()
    return
  }

  const usuario = sessao.session.user

  const { data: rh, error: erroRH } = await supabase
    .from('rh_usuarios')
    .select('nome')
    .eq('user_id', usuario.id)
    .eq('ativo', true)
    .maybeSingle()

  if (erroRH || !rh) {
    await supabase.auth.signOut()
    alert('Acesso não autorizado.')
    window.location.reload()
    return
  }

  document.querySelector('#app').innerHTML = `
    <main class="painel-container">
      <header class="painel-header">
        <img src="/logo-posto-ouro.png" alt="Posto Ouro">
        <div>
          <span>PORTAL DE CARREIRAS</span>
          <h1>Painel do RH</h1>
          <p>Bem-vindo(a), ${escapar(rh.nome)}!</p>
        </div>
        <button id="sair-rh" class="button button-primary">Sair</button>
      </header>

      <section class="painel-conteudo">

        <div class="acoes-candidato">
          <button id="abrir-gestao-vagas" class="button button-primary">
            Gestão de Vagas
          </button>
        </div>

        <h2>Visão geral</h2>
        <p>Acompanhe os indicadores do processo seletivo.</p>

        <div id="dashboard-indicadores" class="dashboard-indicadores"></div>
<div id="grafico-candidaturas" class="grafico-container"></div>
        <h2>Candidaturas recebidas</h2>
        <p>Selecione uma vaga ou o Banco de Talentos para visualizar os candidatos.</p>

        <div class="filtros-candidatos">
          <input
            type="search"
            id="pesquisa-candidato"
            placeholder="Pesquisar candidato pelo nome..."
          >

          <select id="filtro-status">
            <option value="">Todos os status</option>
            <option value="Recebido">Recebido</option>
            <option value="Em triagem">Em triagem</option>
            <option value="Entrevista">Entrevista</option>
            <option value="Aprovado">Aprovado</option>
            <option value="Contratado">Contratado</option>
            <option value="Reprovado">Reprovado</option>
            <option value="Banco de talentos">Banco de talentos</option>
          </select>
        </div>

        <div id="lista-candidatos">Carregando candidaturas...</div>
      </section>
    </main>
  `

document.querySelector('#abrir-gestao-vagas')
  .addEventListener('click', async () => {
    console.log('1 - CLIQUEI NO BOTÃO')

    try {
      console.log('2 - ANTES DE ABRIR')
      await abrirGestaoVagas(abrirPainel, usuario.id)
      console.log('3 - DEPOIS DE ABRIR')
    } catch (erro) {
      console.error('ERRO AO ABRIR GESTÃO DE VAGAS:', erro)
    }
  })
  const lista = document.querySelector('#lista-candidatos')
  const campoPesquisa = document.querySelector('#pesquisa-candidato')
  const filtroStatus = document.querySelector('#filtro-status')

  const { data: candidatos, error } = await supabase
    .from('candidatos')
    .select('*')
    .order('criado_em', { ascending: false })

  if (error) {
    console.error(error)
    lista.textContent = 'Não foi possível carregar as candidaturas.'
    return
  }

  const registros = candidatos || []

  // Busca as vagas cadastradas para exibir também as que ainda não receberam candidatos.
  const { data: vagas, error: erroVagas } = await supabase
    .from('vagas')
    .select('titulo')
    .eq('ativo', true)
    .order('titulo')

  if (erroVagas) {
    console.error('Erro ao carregar vagas:', erroVagas)
  }

 function atualizarIndicadores() {
  const total = registros.length
  const agora = new Date()

  const candidaturasMes = registros.filter(c => {
    const data = new Date(c.criado_em)

    return (
      data.getMonth() === agora.getMonth() &&
      data.getFullYear() === agora.getFullYear()
    )
  }).length

  const ultimosSeisMeses = Array.from({ length: 6 }, (_, indice) => {
    const data = new Date(
      agora.getFullYear(),
      agora.getMonth() - (5 - indice),
      1
    )

    const quantidade = registros.filter(c => {
      const dataCandidatura = new Date(c.criado_em)

      return (
        dataCandidatura.getMonth() === data.getMonth() &&
        dataCandidatura.getFullYear() === data.getFullYear()
      )
    }).length

    return {
      mes: data.toLocaleDateString('pt-BR', { month: 'short' }),
      total: quantidade
    }
  })

  const bancoTalentos = registros.filter(c =>
    c.origem_candidatura !== 'Vaga específica'
  ).length

  const emTriagem = registros.filter(c =>
    c.status === 'Em triagem'
  ).length

  const entrevistas = registros.filter(c =>
    c.status === 'Entrevista'
  ).length

  const pendentes = registros.filter(c =>
    c.status === 'Recebido'
  ).length

  const contratados = registros.filter(c =>
    c.status === 'Contratado'
  ).length

  document.querySelector('#dashboard-indicadores').innerHTML = `
    <div class="indicador-card">
      <span>Total de currículos</span>
      <strong>${total}</strong>
    </div>

    <div class="indicador-card">
      <span>Banco de Talentos</span>
      <strong>${bancoTalentos}</strong>
    </div>

    <div class="indicador-card">
      <span>Candidaturas neste mês</span>
      <strong>${candidaturasMes}</strong>
    </div>

    <div class="indicador-card">
      <span>Em triagem</span>
      <strong>${emTriagem}</strong>
    </div>

    <div class="indicador-card">
      <span>Aguardando análise</span>
      <strong>${pendentes}</strong>
    </div>

    <div class="indicador-card">
      <span>Entrevistas</span>
      <strong>${entrevistas}</strong>
    </div>

    <div class="indicador-card">
      <span>Contratados</span>
      <strong>${contratados}</strong>
    </div>
  `

  const areaGrafico = document.querySelector('#grafico-candidaturas')

  if (areaGrafico) {
    const maiorTotal = Math.max(
      1,
      ...ultimosSeisMeses.map(item => item.total)
    )

    areaGrafico.innerHTML = `
      <div class="grafico-cabecalho">
        <h3>Candidaturas recebidas</h3>
        <span>Últimos 6 meses</span>
      </div>

      <div class="grafico-barras">
        ${ultimosSeisMeses.map(item => `
          <div class="grafico-coluna">
            <strong>${item.total}</strong>

            <div class="grafico-barra-fundo">
              <div
                class="grafico-barra"
                style="height: ${item.total === 0 ? 0 : Math.max(8, item.total / maiorTotal * 100)}%"
              ></div>
            </div>

            <span>${item.mes}</span>
          </div>
        `).join('')}
      </div>
    `
  }
}
  function formatarData(data) {
    return data
      ? new Date(data).toLocaleDateString('pt-BR')
      : 'Não informada'
  }

  function obterGrupos() {
    const termo = campoPesquisa.value.toLowerCase().trim()
    const statusSelecionado = filtroStatus.value

    const candidatosFiltrados = registros.filter(candidato => {
      const nomeCombina = (candidato.nome || '')
        .toLowerCase()
        .includes(termo)

      const statusCombina = !statusSelecionado ||
        candidato.status === statusSelecionado

      return nomeCombina && statusCombina
    })

    const banco = candidatosFiltrados.filter(c =>
      c.origem_candidatura !== 'Vaga específica'
    )

    const candidatosVagas = candidatosFiltrados.filter(c =>
      c.origem_candidatura === 'Vaga específica'
    )

    const grupos = [
      {
        tipo: 'banco',
        titulo: 'Banco de Talentos',
        descricao: 'Currículos recebidos pelo cadastro geral',
        candidatos: banco
      }
    ]

    const titulosVagas = new Set()

    // Inclui vagas cadastradas, mesmo quando ainda não receberam candidatos.
    ;(vagas || []).forEach(vaga => {
      if (vaga.titulo) titulosVagas.add(vaga.titulo)
    })

    // Também inclui vagas que receberam candidaturas, mesmo que estejam inativas.
    candidatosVagas.forEach(candidato => {
      if (candidato.cargo_interesse) {
        titulosVagas.add(candidato.cargo_interesse)
      }
    })

    Array.from(titulosVagas).sort().forEach(titulo => {
      grupos.push({
        tipo: 'vaga',
        titulo,
        descricao: 'Candidaturas para esta oportunidade',
        candidatos: candidatosVagas.filter(c =>
          c.cargo_interesse === titulo
        )
      })
    })

    return grupos
  }

  function renderizarCandidatos() {
    const grupos = obterGrupos()

    if (grupos.length === 0) {
      lista.innerHTML = '<p class="nenhuma-candidatura">Nenhuma candidatura encontrada.</p>'
      return
    }

    lista.innerHTML = grupos.map((grupo, indice) => `
      <article class="grupo-vaga candidato-card">
        <button
          type="button"
          class="abrir-grupo"
          data-grupo="${indice}"
        >
          <span class="grupo-info">
            <strong>${escapar(grupo.titulo)}</strong>
            <small>${escapar(grupo.descricao)}</small>
          </span>

          <span class="grupo-contador">
            ${grupo.candidatos.length}
            ${grupo.candidatos.length === 1 ? 'candidato' : 'candidatos'}
            <span class="seta-grupo">⌄</span>
          </span>
        </button>

        <div class="conteudo-grupo" id="grupo-${indice}" hidden>
          ${
            grupo.candidatos.length === 0
              ? '<p class="grupo-vazio">Nenhum candidato nesta categoria.</p>'
              : grupo.candidatos.map(candidato => `
                <div class="candidato-item">
                  <div class="candidato-cabecalho">
                    <div class="candidato-dados">
                      <strong>${escapar(candidato.nome)}</strong>

                      <p>${escapar(candidato.cargo_interesse || 'Cargo não informado')}</p>

                      <span class="origem-candidato ${candidato.origem_candidatura === 'Vaga específica' ? 'origem-vaga' : 'origem-banco'}">
                        ${escapar(candidato.origem_candidatura || 'Banco de talentos')}
                      </span>

                      <small class="data-candidatura">
                        Recebido em: ${formatarData(candidato.criado_em)}
                      </small>
                    </div>

                    <select
                      class="alterar-status"
                      data-id="${escapar(candidato.id)}"
                    >
                      ${[
                        'Recebido',
                        'Em triagem',
                        'Entrevista',
                        'Aprovado',
                        'Contratado',
                        'Reprovado',
                        'Banco de talentos'
                      ].map(status => `
                        <option
                          value="${status}"
                          ${candidato.status === status ? 'selected' : ''}
                        >
                          ${status}
                        </option>
                      `).join('')}
                    </select>
                  </div>

                  <div class="acoes-candidato">
                    <button
                      class="button button-primary abrir-ficha"
                      data-id="${escapar(candidato.id)}"
                    >
                      Ver ficha
                    </button>

                    <button
                      class="button button-primary ver-curriculo"
                      data-id="${escapar(candidato.id)}"
                    >
                      Abrir currículo PDF
                    </button>

                    <button
                      class="button button-primary abrir-anotacoes"
                      data-id="${escapar(candidato.id)}"
                    >
                      Anotações internas
                    </button>
                  </div>

                  <div
                    class="area-anotacoes"
                    id="anotacoes-${escapar(candidato.id)}"
                    hidden
                  >
                    <h4>Anotações internas do RH</h4>
                    <div class="historico-anotacoes">Carregando...</div>

                    <textarea
                      class="nova-anotacao"
                      placeholder="Registre uma observação sobre este candidato..."
                      rows="4"
                    ></textarea>
                                        <button
                      class="button button-primary salvar-anotacao"
                      data-id="${escapar(candidato.id)}"
                    >
                      Salvar anotação
                    </button>
                  </div>
                </div>
              `).join('')
          }
        </div>
      </article>
    `).join('')

    // Abrir e fechar os grupos.
    lista.querySelectorAll('.abrir-grupo').forEach(botao => {
      botao.addEventListener('click', () => {
        const area = document.querySelector(
          `#grupo-${botao.dataset.grupo}`
        )

        area.hidden = !area.hidden

        const seta = botao.querySelector('.seta-grupo')
        seta.textContent = area.hidden ? '⌄' : '⌃'
      })
    })

    // Abrir ficha completa.
    lista.querySelectorAll('.abrir-ficha').forEach(botao => {
      botao.addEventListener('click', async () => {
        const candidato = registros.find(c =>
          c.id === botao.dataset.id
        )

        if (!candidato) {
          alert('Candidato não encontrado.')
          return
        }

        await abrirFicha(candidato)
      })
    })

    // Abrir currículo PDF.
    lista.querySelectorAll('.ver-curriculo').forEach(botao => {
      botao.addEventListener('click', async () => {
        const candidato = registros.find(c =>
          c.id === botao.dataset.id
        )

        if (!candidato || !candidato.curriculo_path) {
          alert('Currículo não encontrado.')
          return
        }

        const { data, error } = await supabase.storage
          .from('Curriculos')
          .createSignedUrl(candidato.curriculo_path, 60)

        if (error) {
          console.error(error)
          alert('Não foi possível abrir o currículo.')
          return
        }

        window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
      })
    })

    // Alterar status.
    lista.querySelectorAll('.alterar-status').forEach(campo => {
      campo.addEventListener('change', async () => {
        const candidatoId = campo.dataset.id
        const novoStatus = campo.value

        const candidato = registros.find(c => c.id === candidatoId)
        if (!candidato) return

        const statusAnterior = candidato.status
        campo.disabled = true

        const { error } = await supabase
          .from('candidatos')
          .update({ status: novoStatus })
          .eq('id', candidatoId)

        if (error) {
          console.error(error)
          alert('Não foi possível atualizar o status.')
          campo.value = statusAnterior
        } else {
          candidato.status = novoStatus
          atualizarIndicadores()
          renderizarCandidatos()
          alert('Status atualizado com sucesso!')
        }

        campo.disabled = false
      })
    })

    // Abrir anotações internas.
    lista.querySelectorAll('.abrir-anotacoes').forEach(botao => {
      botao.addEventListener('click', async () => {
        const candidatoId = botao.dataset.id
        const area = document.querySelector(
          `#anotacoes-${CSS.escape(candidatoId)}`
        )

        area.hidden = !area.hidden

        if (!area.hidden) {
          await carregarAnotacoes(candidatoId, area)
        }
      })
    })

    // Salvar anotações internas.
    lista.querySelectorAll('.salvar-anotacao').forEach(botao => {
      botao.addEventListener('click', async () => {
        const candidatoId = botao.dataset.id
        const area = document.querySelector(
          `#anotacoes-${CSS.escape(candidatoId)}`
        )

        const campo = area.querySelector('.nova-anotacao')
        const anotacao = campo.value.trim()

        if (!anotacao) {
          alert('Digite uma anotação antes de salvar.')
          return
        }

        botao.disabled = true

        const { error } = await supabase
          .from('anotacoes_candidatos')
          .insert({
            candidato_id: candidatoId,
            anotacao,
            criado_por: usuario.id
          })

        botao.disabled = false

        if (error) {
          console.error(error)
          alert('Não foi possível salvar a anotação.')
          return
        }

        campo.value = ''
        alert('Anotação salva com sucesso!')

        await carregarAnotacoes(candidatoId, area)
      })
    })
  }

  async function carregarAnotacoes(candidatoId, area) {
    const historico = area.querySelector('.historico-anotacoes')
    historico.textContent = 'Carregando anotações...'

    const { data, error } = await supabase
      .from('anotacoes_candidatos')
      .select('anotacao, criado_em, criado_por')
      .eq('candidato_id', candidatoId)
      .order('criado_em', { ascending: false })

    if (error) {
      console.error(error)
      historico.textContent = 'Não foi possível carregar as anotações.'
      return
    }

    if (!data || data.length === 0) {
      historico.innerHTML = '<p>Nenhuma anotação registrada.</p>'
      return
    }

    historico.innerHTML = data.map(item => `
      <div class="anotacao-item">
        <p>${escapar(item.anotacao)}</p>
        <small>
          ${item.criado_em
            ? new Date(item.criado_em).toLocaleString('pt-BR')
            : 'Data não informada'}
        </small>
      </div>
    `).join('')
  }
    async function abrirFicha(candidato) {
    const app = document.querySelector('#app')

    app.innerHTML = `
      <main class="painel-container">
        <header class="painel-header">
          <img src="/logo-posto-ouro.png" alt="Posto Ouro">
          <div>
            <span>PORTAL DE CARREIRAS</span>
            <h1>Ficha do candidato</h1>
            <p>${escapar(candidato.nome)}</p>
          </div>
          <button id="voltar-painel" class="button button-primary">
            Voltar ao painel
          </button>
        </header>

        <section class="painel-conteudo ficha-candidato">
          <h2>Dados pessoais</h2>
          <div class="ficha-bloco">
            <p><strong>Nome:</strong> ${escapar(candidato.nome)}</p>
            <p><strong>Telefone:</strong> ${escapar(candidato.telefone)}</p>
            <p><strong>E-mail:</strong> ${escapar(candidato.email)}</p>
            <p><strong>Cidade:</strong> ${escapar(candidato.cidade)}</p>
            <p><strong>Escolaridade:</strong> ${escapar(candidato.escolaridade)}</p>
          </div>

          <h2>Informações profissionais</h2>
          <div class="ficha-bloco">
            <p><strong>Origem:</strong> ${escapar(candidato.origem_candidatura)}</p>
            <p><strong>Vaga de interesse:</strong> ${escapar(candidato.cargo_interesse)}</p>
            <p><strong>Experiência:</strong> ${escapar(candidato.experiencia)}</p>
            <p><strong>Status atual:</strong> ${escapar(candidato.status)}</p>
            <p><strong>Data de recebimento:</strong> ${formatarData(candidato.criado_em)}</p>
          </div>

          <h2>Currículo</h2>
          <div class="ficha-bloco">
            <button id="ficha-curriculo" class="button button-primary">
              Abrir currículo PDF
            </button>
          </div>

          <h2>Histórico de movimentações</h2>
          <div class="ficha-bloco" id="ficha-historico">
            Carregando histórico...
          </div>

          <h2>Anotações internas do RH</h2>
          <div class="ficha-bloco" id="ficha-anotacoes">
            Carregando anotações...
          </div>
        </section>
      </main>
    `

    document.querySelector('#voltar-painel').addEventListener('click', () => {
      abrirPainel()
    })

    document.querySelector('#ficha-curriculo').addEventListener('click', async () => {
      if (!candidato.curriculo_path) {
        alert('Currículo não encontrado.')
        return
      }

      const { data, error } = await supabase.storage
        .from('Curriculos')
        .createSignedUrl(candidato.curriculo_path, 60)

      if (error) {
        console.error(error)
        alert('Não foi possível abrir o currículo.')
        return
      }

      window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
    })

    const historico = document.querySelector('#ficha-historico')

    const { data: movimentacoes, error: erroHistorico } = await supabase
      .from('historico_candidaturas')
      .select('status_anterior, status_novo, alterado_em, alterado_por')
      .eq('candidato_id', candidato.id)
      .order('alterado_em', { ascending: false })

    if (erroHistorico) {
      console.error(erroHistorico)
      historico.textContent = 'Não foi possível carregar o histórico.'
    } else if (!movimentacoes || movimentacoes.length === 0) {
      historico.textContent = 'Nenhuma movimentação registrada.'
    } else {
      historico.innerHTML = movimentacoes.map(item => `
        <div class="anotacao-item">
          <p>
            <strong>${escapar(item.status_anterior || 'Início')}</strong>
            →
            <strong>${escapar(item.status_novo)}</strong>
          </p>
          <small>
            ${item.alterado_em
              ? new Date(item.alterado_em).toLocaleString('pt-BR')
              : 'Data não informada'}
          </small>
        </div>
      `).join('')
    }

    const anotacoes = document.querySelector('#ficha-anotacoes')

    const { data: registrosAnotacoes, error: erroAnotacoes } = await supabase
      .from('anotacoes_candidatos')
      .select('anotacao, criado_em, criado_por')
      .eq('candidato_id', candidato.id)
      .order('criado_em', { ascending: false })

    if (erroAnotacoes) {
      console.error(erroAnotacoes)
      anotacoes.textContent = 'Não foi possível carregar as anotações.'
    } else if (!registrosAnotacoes || registrosAnotacoes.length === 0) {
      anotacoes.textContent = 'Nenhuma anotação registrada.'
    } else {
      anotacoes.innerHTML = registrosAnotacoes.map(item => `
        <div class="anotacao-item">
          <p>${escapar(item.anotacao)}</p>
          <small>
            ${item.criado_em
              ? new Date(item.criado_em).toLocaleString('pt-BR')
              : 'Data não informada'}
          </small>
        </div>
      `).join('')
    }
  }

  campoPesquisa.addEventListener('input', renderizarCandidatos)
  filtroStatus.addEventListener('change', renderizarCandidatos)

  atualizarIndicadores()
  renderizarCandidatos()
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