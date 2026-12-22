import './style.css'
import { abrirLogin } from './login.js'
import { abrirFormulario } from './formulario.js'
import { supabase } from './supabase.js'

// Teste de conexão com o Supabase
supabase
  .from('candidatos')
  .select('id')
  .limit(1)
  .then(({ error }) => {
    if (error) {
      console.error('Erro na conexão:', error.message)
    } else {
      console.log('Conexão com Supabase funcionando! 💚')
    }
  })

// Página inicial
document.querySelector('#app').innerHTML = `
  <header class="header">
    <div class="container header-content">
      <a href="#" class="brand">
        <img src="/logo-posto-ouro.png" alt="Logo Posto Ouro" class="brand-logo">
        <span>
          <strong>POSTO OURO</strong>
          <small>PORTAL DE CARREIRAS</small>
        </span>
      </a>

      <nav>
        <a href="#inicio">Início</a>
        <a href="#oportunidades">Oportunidades</a>
        <a href="#sobre">Sobre nós</a>
        <a href="#cadastro" class="nav-button">Enviar currículo</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero" id="inicio">
      <div class="container hero-content">
        <div class="hero-text">
          <span class="eyebrow">FAÇA PARTE DO TIME OURO</span>

          <h1>
            Seu próximo passo
            começa <span>aqui.</span>
          </h1>

          <p>
            Venha construir sua história com a gente!
            Encontre oportunidades, desenvolva seu talento
            e faça parte de uma equipe que cresce junto.
          </p>

          <div class="hero-actions">
            <a href="#oportunidades" class="button button-primary">
              Ver oportunidades
            </a>
            <a href="#cadastro" class="button button-outline">
              Cadastrar currículo
            </a>
          </div>

          <div class="hero-note">
            <span class="status-dot"></span>
            Estamos sempre em busca de novos talentos.
          </div>
        </div>

        <div class="hero-card">
          <div class="card-decoration"></div>
          <span class="card-label">NOSSO PROPÓSITO</span>
          <h2>Qualidade e confiança em cada parada.</h2>
          <p>
            Pessoas fazem a diferença. E queremos você
            nessa jornada!
          </p>
          <div class="card-line"></div>
          <strong>TIME OURO</strong>
          <span class="card-caption">JUNTOS SOMOS MAIS FORTES</span>
        </div>
      </div>
    </section>

    <section class="opportunities section" id="oportunidades">
      <div class="container">
        <span class="eyebrow">VENHA CRESCER COM A GENTE</span>
        <h2>Oportunidades para você</h2>
        <p class="section-description">
          Confira nossas vagas disponíveis e encontre
          uma oportunidade para fazer parte do Time Ouro.
        </p>

        <div id="lista-vagas">
          <div class="empty-jobs">
            <div class="empty-icon">✦</div>
            <h3>Carregando oportunidades...</h3>
            <p>Aguarde um instante.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="about section" id="sobre">
      <div class="container about-content">
        <div>
          <span class="eyebrow">SOBRE O POSTO OURO</span>
          <h2>Mais que uma equipe. Somos o Time Ouro.</h2>
        </div>
        <p>
          Acreditamos que são as pessoas que fazem a diferença.
          Buscamos profissionais comprometidos, dispostos a
          aprender e crescer junto com a nossa equipe.
        </p>
      </div>
    </section>

    <section class="registration section" id="cadastro">
      <div class="container registration-content">
        <span class="eyebrow">BANCO DE TALENTOS</span>
        <h2>Não encontrou uma vaga?</h2>
        <p>
          Cadastre seu currículo mesmo quando não houver
          vagas abertas. Queremos conhecer você!
        </p>
        <button class="button button-primary" id="start-registration">
          Quero fazer meu cadastro
        </button>
        <p class="registration-note">
          Seu currículo será recebido pela nossa equipe de Recursos Humanos.
        </p>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-content">
      <strong>POSTO OURO</strong>
      <span>Qualidade e confiança em cada parada.</span>
      <small>© 2026 Posto Ouro. Todos os direitos reservados.</small>

      <a href="#acesso-rh" id="link-rh" class="login-voltar">
        Acesso RH
      </a>
    </div>
  </footer>
`

// Abrir formulário de cadastro
function mostrarFormulario() {
  abrirFormulario()
  window.scrollTo(0, 0)
}

// Botão de cadastro
document
  .querySelector('#start-registration')
  .addEventListener('click', mostrarFormulario)

// Acesso RH
document.querySelector('#link-rh').addEventListener('click', (event) => {
  event.preventDefault()
  abrirLogin()
  window.scrollTo(0, 0)
})

// Links que levam ao cadastro
document.querySelectorAll('a[href="#cadastro"]').forEach(link => {
  link.addEventListener('click', (event) => {
    event.preventDefault()
    mostrarFormulario()
  })
})

// Carregar vagas publicadas
async function carregarVagas() {
  const lista = document.querySelector('#lista-vagas')

  const { data: vagas, error } = await supabase
    .from('vagas')
    .select('*')
    .eq('ativo', true)
    .order('criado_em', { ascending: false })

  if (error) {
    console.error('Erro ao carregar vagas:', error.message)

    lista.innerHTML = `
      <div class="empty-jobs">
        <h3>Não foi possível carregar as vagas.</h3>
        <p>Tente novamente mais tarde.</p>
      </div>
    `
    return
  }

  if (!vagas || vagas.length === 0) {
    lista.innerHTML = `
      <div class="empty-jobs">
        <div class="empty-icon">✦</div>
        <h3>Novas oportunidades em breve!</h3>
        <p>
          Enquanto isso, cadastre seu currículo no nosso
          banco de talentos.
        </p>
        <a href="#cadastro" class="button button-primary" id="cadastrar-sem-vaga">
          Quero cadastrar meu currículo
        </a>
      </div>
    `

    document.querySelector('#cadastrar-sem-vaga')
      .addEventListener('click', (event) => {
        event.preventDefault()
        mostrarFormulario()
      })

    return
  }

lista.innerHTML = vagas.map(vaga => `
  <article class="vaga-card">
    <div class="vaga-card-topo">
      <span class="vaga-status">
        <span class="vaga-status-ponto"></span>
        VAGA ABERTA
      </span>
      <span class="vaga-identidade">TIME OURO</span>
    </div>

    <div class="vaga-card-conteudo">
      <h3>${escaparHTML(vaga.titulo)}</h3>

      <p class="vaga-descricao">
        ${escaparHTML(vaga.descricao || 'Venha fazer parte da nossa equipe!')}
      </p>

      <div class="vaga-informacoes">
        <span>
          <strong>📍</strong>
          ${escaparHTML(vaga.localidade || 'A combinar')}
        </span>
        <span>
          <strong>📄</strong>
          ${escaparHTML(vaga.tipo_contrato || 'Não informado')}
        </span>
        <span>
          <strong>👥</strong>
          ${vaga.quantidade} oportunidade(s)
        </span>
      </div>

      ${vaga.requisitos ? `
        <div class="vaga-requisitos">
          <strong>O QUE ESPERAMOS DE VOCÊ</strong>
          <p>${escaparHTML(vaga.requisitos)}</p>
        </div>
      ` : ''}

      <button class="button button-primary candidatar-vaga">
        Quero me candidatar <span>→</span>
      </button>
    </div>
  </article>
`).join('')

  // Identificar a vaga escolhida pelo candidato
  lista.querySelectorAll('.candidatar-vaga').forEach((botao, indice) => {
    botao.addEventListener('click', () => {
      const vagaEscolhida = vagas[indice].titulo
      abrirFormulario(vagaEscolhida, 'Vaga específica')
      window.scrollTo(0, 0)
    })
  })
} // FECHAMENTO CORRETO DA FUNÇÃO carregarVagas

// Proteger textos exibidos na página
function escaparHTML(valor) {
  return String(valor).replace(/[&<>"']/g, caractere => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[caractere])
}

// Executar carregamento das vagas
carregarVagas()