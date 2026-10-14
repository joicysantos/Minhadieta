'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Substituicao = { nome: string; quantidade: string }
type Ingrediente = { nome: string; quantidade: string; substituicoes: Substituicao[] }
type Refeicao = { horario: string; nome: string; ingredientes: Ingrediente[] }

const dias = [
  { valor: 'segunda', nome: 'Segunda' },
  { valor: 'terca', nome: 'Terça' },
  { valor: 'quarta', nome: 'Quarta' },
  { valor: 'quinta', nome: 'Quinta' },
  { valor: 'sexta', nome: 'Sexta' },
  { valor: 'sabado', nome: 'Sábado' },
  { valor: 'domingo', nome: 'Domingo' },
]

export default function Home() {
  const router = useRouter()

  const [diaSelecionado, setDiaSelecionado] = useState('segunda')
  const [refeicoes, setRefeicoes] = useState<Refeicao[]>([])
  const [loading, setLoading] = useState(false)
  const [usuarioEmail, setUsuarioEmail] = useState('')

  useEffect(() => {
    const carregarDados = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUsuarioEmail(user.email || '')
      carregarDieta(user.id, diaSelecionado)
    }
    carregarDados()
  }, [diaSelecionado])

  const carregarDieta = async (userId: string, dia: string) => {
    setLoading(true)
    const { data } = await supabase
      .from('dietas')
      .select('refeicoes')
      .eq('user_id', userId)
      .eq('dia_semana', dia)
      .maybeSingle()

    setRefeicoes(data?.refeicoes || [])
    setLoading(false)
  }

  const salvarDieta = async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('dietas').upsert({
      user_id: user.id,
      dia_semana: diaSelecionado,
      refeicoes: refeicoes,
    }, { onConflict: 'user_id,dia_semana' })

    if (error) alert('Erro ao salvar: ' + error.message)
    else alert('Dieta salva com sucesso!')
    setLoading(false)
  }

  const adicionarRefeicao = () => {
    setRefeicoes([...refeicoes, { horario: '08:00', nome: 'Nova Refeição', ingredientes: [] }])
  }

  const adicionarIngrediente = (iRef: number) => {
    const copia = [...refeicoes]
    copia[iRef].ingredientes.push({ nome: '', quantidade: '', substituicoes: [] })
    setRefeicoes(copia)
  }

  const adicionarSubstituicao = (iRef: number, iIng: number) => {
    const copia = [...refeicoes]
    copia[iRef].ingredientes[iIng].substituicoes.push({ nome: '', quantidade: '' })
    setRefeicoes(copia)
  }

  const removerRefeicao = (iRef: number) => {
    setRefeicoes(refeicoes.filter((_, idx) => idx !== iRef))
  }

  const gerardorPDF = async () => {
    const html2pdf = (await import('html2pdf.js')).default
    const elemento = document.getElementById('conteudo-dieta')
    if (!elemento) return

    html2pdf().set({
      margin: 8,
      filename: `dieta_${diaSelecionado}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(elemento).save()
  }

  return (
    <div style={{ maxWidth: '500px', margin: '0 auto', padding: '12px', fontFamily: 'system-ui, sans-serif', backgroundColor: '#f9fafb', minHeight: '100vh' }}>
      
      {/* Cabeçalho */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', background: '#fff', padding: '12px', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
        <div>
          <h1 style={{ fontSize: '18px', margin: 0, fontWeight: 'bold', color: '#111827' }}>🥗 Minha Dieta</h1>
          <small style={{ color: '#6b7280', fontSize: '12px' }}>{usuarioEmail}</small>
        </div>
        <button
          onClick={async () => { await supabase.auth.signOut(); router.push('/login') }}
          style={{ padding: '6px 12px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          Sair
        </button>
      </div>

      {/* Seletor de dias */}
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '12px' }}>
        {dias.map(d => (
          <button
            key={d.valor}
            onClick={() => setDiaSelecionado(d.valor)}
            style={{
              padding: '8px 14px',
              borderRadius: '20px',
              border: 'none',
              fontWeight: 'bold',
              fontSize: '13px',
              background: diaSelecionado === d.valor ? '#047857' : '#e5e7eb',
              color: diaSelecionado === d.valor ? '#fff' : '#374151',
              whiteSpace: 'nowrap',
              cursor: 'pointer'
            }}
          >
            {d.nome}
          </button>
        ))}
      </div>

      {/* Conteúdo da Dieta */}
      <div id="conteudo-dieta" style={{ background: '#fff', padding: '14px', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
        <h2 style={{ fontSize: '16px', color: '#047857', borderBottom: '2px solid #047857', paddingBottom: '6px', marginTop: 0 }}>
          {dias.find(d => d.valor === diaSelecionado)?.nome}
        </h2>

        {refeicoes.length === 0 && (
          <p style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', margin: '20px 0' }}>Nenhuma refeição cadastrada para este dia.</p>
        )}

        {refeicoes.map((ref, iRef) => (
          <div key={iRef} style={{ border: '1px solid #e5e7eb', padding: '10px', borderRadius: '8px', marginBottom: '12px', background: '#f8fafc' }}>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
              <input
                type="time"
                value={ref.horario}
                onChange={e => { const c = [...refeicoes]; c[iRef].horario = e.target.value; setRefeicoes(c) }}
                style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
              />
              <input
                type="text"
                value={ref.nome}
                placeholder="Nome (ex: Café)"
                onChange={e => { const c = [...refeicoes]; c[iRef].nome = e.target.value; setRefeicoes(c) }}
                style={{ flex: 1, padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: 'bold' }}
              />
              <button onClick={() => removerRefeicao(iRef)} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '16px', cursor: 'pointer' }}>✕</button>
            </div>

            {ref.ingredientes.map((ing, iIng) => (
              <div key={iIng} style={{ marginLeft: '6px', paddingLeft: '8px', borderLeft: '3px solid #047857', marginBottom: '8px' }}>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    placeholder="Alimento"
                    value={ing.nome}
                    onChange={e => { const c = [...refeicoes]; c[iRef].ingredientes[iIng].nome = e.target.value; setRefeicoes(c) }}
                    style={{ flex: 2, padding: '5px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                  />
                  <input
                    placeholder="Qtd/Grama"
                    value={ing.quantidade}
                    onChange={e => { const c = [...refeicoes]; c[iRef].ingredientes[iIng].quantidade = e.target.value; setRefeicoes(c) }}
                    style={{ flex: 1, padding: '5px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                  />
                </div>

                {ing.substituicoes.map((sub, iSub) => (
                  <div key={iSub} style={{ display: 'flex', gap: '4px', marginTop: '4px', paddingLeft: '8px' }}>
                    <input
                      placeholder="Substituto"
                      value={sub.nome}
                      onChange={e => { const c = [...refeicoes]; c[iRef].ingredientes[iIng].substituicoes[iSub].nome = e.target.value; setRefeicoes(c) }}
                      style={{ flex: 2, padding: '4px', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '11px', background: '#fff' }}
                    />
                    <input
                      placeholder="Qtd"
                      value={sub.quantidade}
                      onChange={e => { const c = [...refeicoes]; c[iRef].ingredientes[iIng].substituicoes[iSub].quantidade = e.target.value; setRefeicoes(c) }}
                      style={{ flex: 1, padding: '4px', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '11px', background: '#fff' }}
                    />
                  </div>
                ))}

                <button
                  onClick={() => adicionarSubstituicao(iRef, iIng)}
                  style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '11px', cursor: 'pointer', marginTop: '2px', padding: 0 }}
                >
                  + Opção de substituição
                </button>
              </div>
            ))}

            <button
              onClick={() => adicionarIngrediente(iRef)}
              style={{ padding: '4px 8px', fontSize: '11px', background: '#e2e8f0', border: 'none', borderRadius: '4px', marginTop: '4px', cursor: 'pointer' }}
            >
              + Ingrediente
            </button>
          </div>
        ))}

        <button
          onClick={adicionarRefeicao}
          style={{ width: '100%', padding: '10px', background: '#f1f5f9', border: '1px dashed #94a3b8', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', color: '#475569', cursor: 'pointer' }}
        >
          + Adicionar Refeição
        </button>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
        <button
          onClick={salvarDieta}
          disabled={loading}
          style={{ flex: 1, padding: '12px', background: '#047857', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
        >
          {loading ? 'Salvando...' : 'Salvar Dieta'}
        </button>

        <button
          onClick={gerardorPDF}
          style={{ padding: '12px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
        >
          Baixar PDF
        </button>
      </div>
    </div>
  )
}