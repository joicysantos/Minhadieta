'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const router = useRouter()
  
  // Abas: 'login' | 'cadastro' | 'mudar_senha'
  const [abaAtiva, setAbaAtiva] = useState<'login' | 'cadastro' | 'mudar_senha'>('login')

  // Campos de formulário
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  
  // Campos específicos para mudar a senha
  const [senhaAntiga, setSenhaAntiga] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('')

  const [loading, setLoading] = useState(false)
  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null)

  const inputStyle = {
    padding: '10px',
    borderRadius: '6px',
    border: '1.5px solid #374151',
    fontSize: '14px',
    color: '#000000',
    backgroundColor: '#ffffff',
    fontWeight: '500' as const,
    width: '100%',
    marginBottom: '10px'
  }

  const limparCampos = () => {
    setSenha('')
    setSenhaAntiga('')
    setNovaSenha('')
    setConfirmarNovaSenha('')
    setMensagem(null)
  }

  // 1. AÇÃO: FAZER LOGIN
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMensagem(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    })

    if (error) {
      setMensagem({ tipo: 'erro', texto: 'Erro ao entrar: ' + error.message })
      setLoading(false)
      return
    }

    router.push('/')
  }

  // 2. AÇÃO: FAZER CADASTRO
  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMensagem(null)

    if (senha.length < 6) {
      setMensagem({ tipo: 'erro', texto: 'A senha deve ter no mínimo 6 caracteres.' })
      setLoading(false)
      return
    }

    const { error } = await supabase.auth.signUp({
      email,
      password: senha,
    })

    if (error) {
      setMensagem({ tipo: 'erro', texto: 'Erro no cadastro: ' + error.message })
    } else {
      setMensagem({ tipo: 'sucesso', texto: '🎉 Cadastro realizado com sucesso! Você já pode fazer login.' })
      setAbaAtiva('login')
      limparCampos()
    }

    setLoading(false)
  }

  // 3. AÇÃO: MUDAR A SENHA (VALIDA A SENHA ANTIGA E ATUALIZA)
  const handleMudarSenha = async (e: React.FormEvent) => {
    e.preventDefault()
    setMensagem(null)

    if (novaSenha.length < 6) {
      setMensagem({ tipo: 'erro', texto: 'A nova senha deve ter pelo menos 6 caracteres.' })
      return
    }

    if (novaSenha !== confirmarNovaSenha) {
      setMensagem({ tipo: 'erro', texto: 'A nova senha e a confirmação não coincidem.' })
      return
    }

    setLoading(true)

    try {
      // Passo A: Tenta autenticar o utilizador com o e-mail e a SENHA ANTIGA para confirmar identidade
      const { error: errorAuth } = await supabase.auth.signInWithPassword({
        email,
        password: senhaAntiga,
      })

      if (errorAuth) {
        setMensagem({ tipo: 'erro', texto: 'A senha antiga/atual informada está incorreta.' })
        setLoading(false)
        return
      }

      // Passo B: Com a sessão iniciada, atualiza para a NOVA SENHA
      const { error: errorUpdate } = await supabase.auth.updateUser({
        password: novaSenha,
      })

      if (errorUpdate) {
        setMensagem({ tipo: 'erro', texto: 'Erro ao atualizar senha: ' + errorUpdate.message })
      } else {
        // Passo C: Encerra a sessão atual para obrigar o utilizador a fazer login com a nova senha
        await supabase.auth.signOut()
        setMensagem({ tipo: 'sucesso', texto: '🎉 Senha alterada com sucesso! Faça login com a sua nova senha.' })
        setAbaAtiva('login')
        limparCampos()
      }
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: 'Ocorreu um erro ao alterar a senha.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '420px', margin: '40px auto', padding: '20px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' }}>
        
        <h1 style={{ fontSize: '22px', fontWeight: 'bold', color: '#047857', marginBottom: '18px', textAlign: 'center' }}>
          🥗 Minha Dieta
        </h1>

        {/* NAVEGAÇÃO POR ABAS */}
        <div style={{ display: 'flex', gap: '4px', marginBottom: '18px', background: '#f3f4f6', padding: '4px', borderRadius: '8px' }}>
          <button
            type="button"
            onClick={() => { setAbaAtiva('login'); limparCampos() }}
            style={{
              flex: 1,
              padding: '8px 4px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 'bold',
              cursor: 'pointer',
              background: abaAtiva === 'login' ? '#047857' : 'transparent',
              color: abaAtiva === 'login' ? '#fff' : '#374151',
            }}
          >
            Entrar
          </button>

          <button
            type="button"
            onClick={() => { setAbaAtiva('cadastro'); limparCampos() }}
            style={{
              flex: 1,
              padding: '8px 4px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 'bold',
              cursor: 'pointer',
              background: abaAtiva === 'cadastro' ? '#047857' : 'transparent',
              color: abaAtiva === 'cadastro' ? '#fff' : '#374151',
            }}
          >
            Cadastrar
          </button>

          <button
            type="button"
            onClick={() => { setAbaAtiva('mudar_senha'); limparCampos() }}
            style={{
              flex: 1,
              padding: '8px 4px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 'bold',
              cursor: 'pointer',
              background: abaAtiva === 'mudar_senha' ? '#047857' : 'transparent',
              color: abaAtiva === 'mudar_senha' ? '#fff' : '#374151',
            }}
          >
            Mudar Senha
          </button>
        </div>

        {/* EXIBIÇÃO DE MENSAGENS DE ERRO OU SUCESSO */}
        {mensagem && (
          <div style={{
            padding: '10px',
            borderRadius: '6px',
            marginBottom: '14px',
            fontSize: '13px',
            fontWeight: 'bold',
            background: mensagem.tipo === 'sucesso' ? '#d1fae5' : '#fee2e2',
            color: mensagem.tipo === 'sucesso' ? '#065f46' : '#991b1b'
          }}>
            {mensagem.texto}
          </div>
        )}

        {/* 1. ABA DE LOGIN */}
        {abaAtiva === 'login' && (
          <form onSubmit={handleLogin}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>E-mail</label>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Senha</label>
            <input
              type="password"
              required
              placeholder="Sua senha"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              style={inputStyle}
            />

            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '12px', background: '#047857', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', marginTop: '6px' }}
            >
              {loading ? 'Acessando...' : 'Entrar no Sistema'}
            </button>
          </form>
        )}

        {/* 2. ABA DE CADASTRO */}
        {abaAtiva === 'cadastro' && (
          <form onSubmit={handleCadastro}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>E-mail</label>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Criar Senha</label>
            <input
              type="password"
              required
              placeholder="Mínimo 6 caracteres"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              style={inputStyle}
            />

            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', marginTop: '6px' }}
            >
              {loading ? 'Cadastrando...' : 'Criar Nova Conta'}
            </button>
          </form>
        )}

        {/* 3. ABA DE MUDAR SENHA */}
        {abaAtiva === 'mudar_senha' && (
          <form onSubmit={handleMudarSenha}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>E-mail da Conta</label>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Senha Antiga (Atual)</label>
            <input
              type="password"
              required
              placeholder="Sua senha antiga"
              value={senhaAntiga}
              onChange={e => setSenhaAntiga(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Nova Senha</label>
            <input
              type="password"
              required
              placeholder="Mínimo 6 caracteres"
              value={novaSenha}
              onChange={e => setNovaSenha(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Confirmar Nova Senha</label>
            <input
              type="password"
              required
              placeholder="Repita a nova senha"
              value={confirmarNovaSenha}
              onChange={e => setConfirmarNovaSenha(e.target.value)}
              style={inputStyle}
            />

            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', marginTop: '6px' }}
            >
              {loading ? 'Alterando...' : 'Confirmar Alteração de Senha'}
            </button>
          </form>
        )}

      </div>
    </div>
  )
}