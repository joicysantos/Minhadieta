'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  
  // Estados para a funcionalidade de alterar senha
  const [modoMudarSenha, setModoMudarSenha] = useState(false)
  const [senhaAtual, setSenhaAtual] = useState('')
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

  // Função para Entrar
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

  // Função para Mudar a Senha (Valida senha atual + define nova)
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

    // 1. Valida se a senha ATUAL está correta fazendo re-autenticação
    const { error: errorAuth } = await supabase.auth.signInWithPassword({
      email,
      password: senhaAtual,
    })

    if (errorAuth) {
      setMensagem({ tipo: 'erro', texto: 'A senha atual informada está incorreta.' })
      setLoading(false)
      return
    }

    // 2. Atualiza para a NOVA senha
    const { error: errorUpdate } = await supabase.auth.updateUser({
      password: novaSenha,
    })

    if (errorUpdate) {
      setMensagem({ tipo: 'erro', texto: 'Erro ao atualizar senha: ' + errorUpdate.message })
    } else {
      setMensagem({ tipo: 'sucesso', texto: '🎉 Senha alterada com sucesso! Você já pode entrar.' })
      setModoMudarSenha(false)
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmarNovaSenha('')
      setSenha('')
    }

    setLoading(false)
  }

  return (
    <div style={{ maxWidth: '400px', margin: '40px auto', padding: '20px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' }}>
        <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: '#047857', marginBottom: '16px', textAlign: 'center' }}>
          🥗 Minha Dieta
        </h1>

        {mensagem && (
          <div style={{
            padding: '10px',
            borderRadius: '6px',
            marginBottom: '12px',
            fontSize: '13px',
            fontWeight: 'bold',
            background: mensagem.tipo === 'sucesso' ? '#d1fae5' : '#fee2e2',
            color: mensagem.tipo === 'sucesso' ? '#065f46' : '#991b1b'
          }}>
            {mensagem.texto}
          </div>
        )}

        {!modoMudarSenha ? (
          /* FORMULÁRIO DE LOGIN */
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
              {loading ? 'Entrando...' : 'Entrar'}
            </button>

            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => { setModoMudarSenha(true); setMensagem(null) }}
                style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                🔒 Deseja alterar sua senha?
              </button>
            </div>
          </form>
        ) : (
          /* FORMULÁRIO DE ALTERAÇÃO DE SENHA */
          <form onSubmit={handleMudarSenha}>
            <h3 style={{ fontSize: '15px', fontWeight: 'bold', color: '#000', marginBottom: '12px' }}>Alterar Senha</h3>

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>E-mail da Conta</label>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Senha Atual</label>
            <input
              type="password"
              required
              placeholder="Digite a senha atual"
              value={senhaAtual}
              onChange={e => setSenhaAtual(e.target.value)}
              style={inputStyle}
            />

            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Nova Senha</label>
            <input
              type="password"
              required
              placeholder="Digite a nova senha (mínimo 6 dígitos)"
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
              {loading ? 'Atualizando...' : 'Confirmar e Alterar Senha'}
            </button>

            <div style={{ marginTop: '12px', textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => { setModoMudarSenha(false); setMensagem(null) }}
                style={{ background: 'none', border: 'none', color: '#4b5563', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                ← Voltar para o Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}