import { supabase } from './supabase.js'
import { abrirPainel } from './painel.js'

export function abrirLogin() {
  document.querySelector('#app').innerHTML = `
    <main class="login-container">
      <section class="login-card">
        <img
          src="/logo-posto-ouro.png"
          alt="Posto Ouro"
          class="login-logo"
        >

        <h1>Acesso RH</h1>
        <p>Portal de Carreiras | Posto Ouro</p>

        <form id="login-form">
          <label for="email">E-mail</label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder="Digite seu e-mail"
            required
          >

          <label for="senha">Senha</label>
          <input
            type="password"
            id="senha"
            name="senha"
            placeholder="Digite sua senha"
            required
          >

          <button type="submit" class="button button-primary">
            Entrar
          </button>

          <p id="login-message" role="alert"></p>
        </form>

        <a href="/" class="login-voltar">Voltar ao portal</a>
      </section>
    </main>
  `

  const form = document.querySelector('#login-form')
  const mensagem = document.querySelector('#login-message')
  const botao = form.querySelector('button')

  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    botao.disabled = true
    botao.textContent = 'Verificando acesso...'
    mensagem.textContent = ''

    const email = form.email.value.trim()
    const senha = form.senha.value

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: senha
      })

      if (error) throw error

      const { data: rh, error: erroRH } = await supabase
        .from('rh_usuarios')
        .select('nome')
        .eq('user_id', data.user.id)
        .eq('ativo', true)
        .maybeSingle()

      if (erroRH) throw erroRH

      if (!rh) {
        await supabase.auth.signOut()
        throw new Error('Este usuário não possui autorização para acessar o RH.')
      }

   await abrirPainel()

    } catch (erro) {
      console.error('Erro no login:', erro)
      mensagem.textContent = erro.message || 'Não foi possível entrar.'
      mensagem.style.color = 'red'
    } finally {
      botao.disabled = false
      botao.textContent = 'Entrar'
    }
  })
}