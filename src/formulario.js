import { supabase } from './supabase.js'

export function abrirFormulario(
  vagaSelecionada = '',
  origemCandidatura = 'Banco de talentos'
) {
  const LIMITE_CURRICULO = 5 * 1024 * 1024
  const app = document.querySelector('#app')

  app.innerHTML = `
    <header class="header">
      <div class="container header-content">
        <a href="/" class="brand">
          <img src="/logo-posto-ouro.png" alt="Logo Posto Ouro" class="brand-logo">
          <span>
            <strong>POSTO OURO</strong>
            <small>PORTAL DE CARREIRAS</small>
          </span>
        </a>
      </div>
    </header>

    <main class="form-page">
      <div class="container form-container">

        <a href="/" class="back-link">← Voltar ao início</a>

        <div class="form-heading">
          <span class="eyebrow">BANCO DE TALENTOS</span>
          <h1>Faça parte do <span>Time Ouro!</span></h1>
          <p>
            Queremos conhecer você! Preencha seus dados
            e envie seu currículo para nossa equipe de RH.
          </p>
        </div>

        <form id="candidate-form">

          <div class="form-section">
            <h2>01. Dados pessoais</h2>

            <label>Nome completo *</label>
            <input type="text" name="nome" placeholder="Digite seu nome completo" required>

            <div class="form-grid">
              <div>
                <label>Telefone / WhatsApp *</label>
                <input type="tel" name="telefone" placeholder="(82) 99999-9999" required>
              </div>

              <div>
                <label>E-mail *</label>
                <input type="email" name="email" placeholder="seuemail@email.com" required>
              </div>
            </div>

            <label>Cidade onde reside *</label>
            <input type="text" name="cidade" placeholder="Ex.: Maceió - AL" required>
          </div>

          <div class="form-section">
            <h2>02. Perfil profissional</h2>

            <label>Escolaridade *</label>
            <select name="escolaridade" required>
              <option value="">Selecione sua escolaridade</option>
              <option>Ensino fundamental incompleto</option>
              <option>Ensino fundamental completo</option>
              <option>Ensino médio incompleto</option>
              <option>Ensino médio completo</option>
              <option>Ensino superior incompleto</option>
              <option>Ensino superior completo</option>
              <option>Pós-graduação</option>
            </select>

            <label>Cargo de interesse *</label>
            <select name="cargo_interesse" required>
              <option value="">Selecione uma opção</option>
              <option>Frentista</option>
              <option>Operador(a) de Caixa</option>
              <option>Atendente de Loja</option>
              <option>Auxiliar de Serviços Gerais</option>
              <option>Administrativo</option>
              <option>Outra oportunidade</option>
            </select>

            <label>Conte um pouco sobre sua experiência profissional *</label>
            <textarea
              name="experiencia"
              rows="5"
              placeholder="Fale sobre suas experiências, habilidades e conhecimentos..."
              required
            ></textarea>
          </div>

          <div class="form-section">
            <h2>03. Seu currículo</h2>

            <label>Selecione seu currículo em PDF *</label>
            <input
              type="file"
              name="curriculo"
              accept=".pdf,application/pdf"
              required
            >
            <small>Formato PDF. Tamanho máximo: 5 MB.</small>
          </div>

          <div class="form-section consent-section">
            <label class="consent-label">
              <input type="checkbox" name="consentimento" required>
              <span>
                Autorizo o Posto Ouro a coletar e utilizar meus dados pessoais
                e currículo para fins de recrutamento e seleção, conforme
                a legislação de proteção de dados (LGPD).
              </span>
            </label>
          </div>

          <button type="submit" class="button button-primary form-submit">
            Enviar minha candidatura
          </button>

          <p class="form-footer">
            * Campos obrigatórios. Seus dados serão tratados com confidencialidade.
          </p>

        </form>
      </div>
    </main>
  `

  const form = document.querySelector('#candidate-form')
  const campoCargo = form.querySelector('[name="cargo_interesse"]')

  if (vagaSelecionada) {
    const opcaoExistente = Array.from(campoCargo.options)
      .find(opcao => opcao.value === vagaSelecionada)

    if (!opcaoExistente) {
      const novaOpcao = document.createElement('option')
      novaOpcao.value = vagaSelecionada
      novaOpcao.textContent = vagaSelecionada
      campoCargo.appendChild(novaOpcao)
    }

    campoCargo.value = vagaSelecionada
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    const botao = form.querySelector('button[type="submit"]')
    const dados = new FormData(form)
    const arquivo = dados.get('curriculo')

    if (!arquivo || arquivo.size === 0) {
      alert('Selecione seu currículo em PDF.')
      return
    }

    if (arquivo.type !== 'application/pdf') {
      alert('O arquivo precisa estar no formato PDF.')
      return
    }

    if (arquivo.size > LIMITE_CURRICULO) {
      alert('O currículo deve ter no máximo 5 MB.')
      return
    }

    if (!dados.get('consentimento')) {
      alert('É necessário autorizar o uso dos dados para continuar.')
      return
    }

    botao.disabled = true
    botao.textContent = 'Enviando candidatura...'

    try {
      const identificador = crypto.randomUUID()
      const caminho = `incoming/${identificador}.pdf`

      const { error: erroUpload } = await supabase.storage
        .from('Curriculos')
        .upload(caminho, arquivo, {
          contentType: 'application/pdf',
          upsert: false
        })

      if (erroUpload) throw erroUpload

      const candidato = {
        nome: dados.get('nome').trim(),
        telefone: dados.get('telefone').trim(),
        email: dados.get('email').trim(),
        cidade: dados.get('cidade').trim(),
        escolaridade: dados.get('escolaridade'),
        experiencia: dados.get('experiencia').trim(),
        cargo_interesse: dados.get('cargo_interesse'),
        origem_candidatura: origemCandidatura,
        curriculo_path: caminho,
        consentimento: true,
        consentimento_em: new Date().toISOString()
      }

      const { error: erroCadastro } = await supabase
        .from('candidatos')
        .insert([candidato])

      if (erroCadastro) throw erroCadastro

form.innerHTML = `
        <div class="success-card">
          <div class="success-icon">✓</div>

          <span class="success-eyebrow">TIME OURO</span>

          <h2>Sua candidatura foi recebida!</h2>

          <p class="success-message">
            Ficamos felizes com seu interesse em fazer parte da nossa equipe.
          </p>

          <p class="success-description">
            Nossa equipe de Recursos Humanos recebeu seus dados e currículo.
            Agora é só aguardar. Boa sorte nessa jornada!
          </p>

          <div class="success-divider"></div>

          <strong>Qualidade e confiança em cada parada.</strong>

          <a href="/" class="button button-primary">
            Voltar ao início →
          </a>
        </div>
      `

      window.scrollTo(0, 0)

    } catch (erro) {
      console.error('Erro ao enviar candidatura:', erro)
      alert('Não foi possível enviar sua candidatura. Tente novamente.')

      botao.disabled = false
      botao.textContent = 'Enviar minha candidatura'
    }
  })
}