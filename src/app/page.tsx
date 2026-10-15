'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Substituicao = { nome: string; quantidade: string }
type Ingrediente = { nome: string; quantidade: string; substituicoes: Substituicao[] }
type Refeicao = { horario: string; nome: string; opcaoRotulo?: string; ingredientes: Ingrediente[]; receitaOuObs?: string }

const DIAS_SEMANA = [
  { valor: 'segunda', nome: 'Segunda-feira' },
  { valor: 'terca', nome: 'Terça-feira' },
  { valor: 'quarta', nome: 'Quarta-feira' },
  { valor: 'quinta', nome: 'Quinta-feira' },
  { valor: 'sexta', nome: 'Sexta-feira' },
  { valor: 'sabado', nome: 'Sábado' },
  { valor: 'domingo', nome: 'Domingo' },
]

const ETAPAS_REFEICOES = [
  { id: 'cafe', titulo: 'Café da Manhã', horarioPadrao: '07:30' },
  { id: 'lanche_manha', titulo: 'Lanche da Manhã (Opcional)', horarioPadrao: '09:30' },
  { id: 'almoco', titulo: 'Almoço', horarioPadrao: '12:00' },
  { id: 'lanche_tarde', titulo: 'Lanche da Tarde', horarioPadrao: '15:00' },
  { id: 'jantar', titulo: 'Jantar', horarioPadrao: '19:00' },
  { id: 'ceia', titulo: 'Ceia (Opcional)', horarioPadrao: '21:30' },
]

export default function Home() {
  const router = useRouter()
  const [diaSelecionado, setDiaSelecionado] = useState('segunda')
  const [refeicoes, setRefeicoes] = useState<Refeicao[]>([])
  const [loading, setLoading] = useState(false)
  const [usuarioEmail, setUsuarioEmail] = useState('')
  const [modoWizard, setModoWizard] = useState(false)

  // Estado do Assistente (Wizard)
  const [etapaIndice, setEtapaIndice] = useState(0)
  const [opcaoNumero, setOpcaoNumero] = useState(1)
  const [horarioAtual, setHorarioAtual] = useState('07:30')
  const [ingredientesTemp, setIngredientesTemp] = useState<Ingrediente[]>([])
  const [receitaObsTemp, setReceitaObsTemp] = useState('')

  // Formulário do Ingrediente Atual
  const [nomeAlimento, setNomeAlimento] = useState('')
  const [qtdAlimento, setQtdAlimento] = useState('')
  const [temSubstituicao, setTemSubstituicao] = useState<boolean | null>(null)
  const [substituicoesTemp, setSubstituicoesTemp] = useState<Substituicao[]>([])
  const [nomeSub, setNomeSub] = useState('')
  const [qtdSub, setQtdSub] = useState('')

  // Perguntas Extras (Fruta / Aveia / Receita)
  const [perguntaFruta, setPerguntaFruta] = useState<boolean | null>(null)
  const [nomeFruta, setNomeFruta] = useState('')
  const [qtdFruta, setQtdFruta] = useState('')

  const [perguntaAveia, setPerguntaAveia] = useState<boolean | null>(null)
  const [qtdAveia, setQtdAveia] = useState('')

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

  const salvarDietaNoBanco = async (novasRefeicoes: Refeicao[]) => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('dietas').upsert({
      user_id: user.id,
      dia_semana: diaSelecionado,
      refeicoes: novasRefeicoes,
    }, { onConflict: 'user_id,dia_semana' })

    if (error) alert('Erro ao salvar no banco: ' + error.message)
    setLoading(false)
  }

  const iniciarCadastroGuiado = () => {
    setModoWizard(true)
    setEtapaIndice(0)
    resetarRefeicaoTemp(0, 1)
  }

  const resetarRefeicaoTemp = (idxEtapa: number, numOpcao: number) => {
    const etapa = ETAPAS_REFEICOES[idxEtapa]
    setHorarioAtual(etapa.horarioPadrao)
    setOpcaoNumero(numOpcao)
    setIngredientesTemp([])
    setReceitaObsTemp('')
    resetarFormIngrediente()
  }

  const resetarFormIngrediente = () => {
    setNomeAlimento('')
    setQtdAlimento('')
    setTemSubstituicao(null)
    setSubstituicoesTemp([])
    setNomeSub('')
    setQtdSub('')
    setPerguntaFruta(null)
    setNomeFruta('')
    setQtdFruta('')
    setPerguntaAveia(null)
    setQtdAveia('')
  }

  const adicionarSubstituicaoLista = () => {
    if (!nomeSub.trim()) return
    setSubstituicoesTemp([...substituicoesTemp, { nome: nomeSub, quantidade: qtdSub }])
    setNomeSub('')
    setQtdSub('')
  }

  const confirmarIngrediente = () => {
    if (!nomeAlimento.trim()) {
      alert('Informe o nome do alimento ou item.')
      return
    }

    const novoIng: Ingrediente = {
      nome: nomeAlimento,
      quantidade: qtdAlimento,
      substituicoes: [...substituicoesTemp]
    }

    const novosIngredientes = [...ingredientesTemp, novoIng]

    // Adiciona Fruta se informada
    if (perguntaFruta && nomeFruta) {
      novosIngredientes.push({
        nome: nomeFruta,
        quantidade: qtdFruta,
        substituicoes: []
      })
    }

    // Adiciona Aveia se informada
    if (perguntaAveia && qtdAveia) {
      novosIngredientes.push({
        nome: 'Aveia em flocos finos',
        quantidade: qtdAveia,
        substituicoes: [{ nome: 'Psyllium', quantidade: '1 Colher(es) de sopa (10g)' }]
      })
    }

    setIngredientesTemp(novosIngredientes)
    resetarFormIngrediente()
    alert('Item cadastrado com sucesso!')
  }

  const finalizarOpcaoRefeicao = (desejaOutraOpcao: boolean) => {
    const etapa = ETAPAS_REFEICOES[etapaIndice]
    const rotuloOpcao = opcaoNumero > 1 ? ` (Opção ${opcaoNumero})` : ''
    
    const novaRefeicao: Refeicao = {
      horario: horarioAtual,
      nome: `${etapa.titulo}${rotuloOpcao}`,
      opcaoRotulo: rotuloOpcao,
      ingredientes: ingredientesTemp,
      receitaOuObs: receitaObsTemp.trim() ? receitaObsTemp : undefined
    }

    const listaAtualizada = [...refeicoes, novaRefeicao]
    setRefeicoes(listaAtualizada)
    salvarDietaNoBanco(listaAtualizada)

    if (desejaOutraOpcao) {
      // Cadastrar outra opção para a mesma refeição
      const proximaOpcao = opcaoNumero + 1
      resetarRefeicaoTemp(etapaIndice, proximaOpcao)
    } else {
      // Avançar para a próxima refeição do dia
      if (etapaIndice + 1 < ETAPAS_REFEICOES.length) {
        const proximaEtapa = etapaIndice + 1
        setEtapaIndice(proximaEtapa)
        resetarRefeicaoTemp(proximaEtapa, 1)
      } else {
        alert('🎉 Cadastro da dieta para ' + DIAS_SEMANA.find(d => d.valor === diaSelecionado)?.nome + ' concluído com sucesso!')
        setModoWizard(false)
      }
    }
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
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '14px', fontFamily: 'system-ui, -apple-system, sans-serif', backgroundColor: '#f3f4f6', minHeight: '100vh' }}>
      
      {/* Cabeçalho */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', background: '#fff', padding: '12px 16px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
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

      {/* Seleção de Dia da Semana */}
      <div style={{ background: '#fff', padding: '12px', borderRadius: '10px', marginBottom: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <label style={{ display: 'block', fontWeight: 'bold', fontSize: '13px', marginBottom: '6px', color: '#374151' }}>
          Qual dia da semana deseja visualizar / cadastrar?
        </label>
        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
          {DIAS_SEMANA.map(d => (
            <button
              key={d.valor}
              onClick={() => { setDiaSelecionado(d.valor); setModoWizard(false) }}
              style={{
                padding: '8px 12px',
                borderRadius: '20px',
                border: 'none',
                fontWeight: 'bold',
                fontSize: '12px',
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
      </div>

      {/* MODAL / PAINEL DE CADASTRO GUIADO (WIZARD) */}
      {modoWizard ? (
        <div style={{ background: '#fff', padding: '18px', borderRadius: '12px', border: '2px solid #047857', marginBottom: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5e7eb', paddingBottom: '10px', marginBottom: '12px' }}>
            <div>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 'bold', color: '#047857' }}>
                Etapa {etapaIndice + 1} de {ETAPAS_REFEICOES.length}
              </span>
              <h2 style={{ margin: 0, fontSize: '17px', color: '#111827' }}>
                CADASTRO: {ETAPAS_REFEICOES[etapaIndice].titulo.toUpperCase()} {opcaoNumero > 1 ? `(OPÇÃO ${opcaoNumero})` : ''}
              </h2>
            </div>
            <button
              onClick={() => setModoWizard(false)}
              style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              Cancelar
            </button>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#4b5563' }}>Horário da Refeição:</label>
            <input
              type="time"
              value={horarioAtual}
              onChange={e => setHorarioAtual(e.target.value)}
              style={{ marginLeft: '8px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #d1d5db' }}
            />
          </div>

          {/* ITENS JÁ ADICIONADOS NESSA OPÇÃO */}
          {ingredientesTemp.length > 0 && (
            <div style={{ background: '#f0fdf4', padding: '10px', borderRadius: '8px', marginBottom: '14px', border: '1px solid #bbf7d0' }}>
              <strong style={{ fontSize: '12px', color: '#166534' }}>Itens cadastrados nesta opção:</strong>
              <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: '13px', color: '#15803d' }}>
                {ingredientesTemp.map((item, idx) => (
                  <li key={idx}>
                    <strong>{item.nome}</strong> {item.quantidade && `- ${item.quantidade}`}
                    {item.substituicoes.length > 0 && ` (${item.substituicoes.length} substituição(ões))`}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* PERGUNTAS DO ITEM ATUAL */}
          <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb', marginBottom: '12px' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#1f2937' }}>Adicionar Item / Alimento:</h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
              <input
                type="text"
                placeholder="Qual opção / alimento? (ex: Pão de forma integral)"
                value={nomeAlimento}
                onChange={e => setNomeAlimento(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '13px' }}
              />
              <input
                type="text"
                placeholder="Quantidade? (ex: 2 Fatia(s) (50g))"
                value={qtdAlimento}
                onChange={e => setQtdAlimento(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '13px' }}
              />
            </div>

            {/* SUBSTITUIÇÕES */}
            <div style={{ marginTop: '10px', borderTop: '1px dashed #d1d5db', paddingTop: '10px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>Possui Substituição para este item?</label>
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  onClick={() => setTemSubstituicao(true)}
                  style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: temSubstituicao === true ? '#047857' : '#e5e7eb', color: temSubstituicao === true ? '#fff' : '#374151', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                >
                  Sim
                </button>
                <button
                  onClick={() => { setTemSubstituicao(false); setSubstituicoesTemp([]) }}
                  style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: temSubstituicao === false ? '#ef4444' : '#e5e7eb', color: temSubstituicao === false ? '#fff' : '#374151', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                >
                  Não
                </button>
              </div>

              {temSubstituicao && (
                <div style={{ marginTop: '10px', background: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#2563eb' }}>Cadastrar Substituição:</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                    <input
                      type="text"
                      placeholder="Qual substituição? (ex: Cuscuz de milho)"
                      value={nomeSub}
                      onChange={e => setNomeSub(e.target.value)}
                      style={{ padding: '6px', borderRadius: '4px', border: '1px solid #d1d5db', fontSize: '12px' }}
                    />
                    <input
                      type="text"
                      placeholder="Quantidade? (ex: 1 Pedaço médio (135g))"
                      value={qtdSub}
                      onChange={e => setQtdSub(e.target.value)}
                      style={{ padding: '6px', borderRadius: '4px', border: '1px solid #d1d5db', fontSize: '12px' }}
                    />
                    <button
                      onClick={adicionarSubstituicaoLista}
                      style={{ padding: '6px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                      + Adicionar esta opção de substituição
                    </button>
                  </div>

                  {substituicoesTemp.length > 0 && (
                    <div style={{ marginTop: '8px' }}>
                      <small style={{ fontWeight: 'bold', color: '#4b5563' }}>Substituições adicionadas:</small>
                      <ul style={{ margin: '4px 0 0 16px', padding: 0, fontSize: '11px', color: '#4b5563' }}>
                        {substituicoesTemp.map((s, i) => (
                          <li key={i}>{s.nome} - {s.quantidade}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* PERGUNTAS ESPECÍFICAS DE FRUTA / AVEIA NO CAFÉ */}
            {etapaIndice === 0 && (
              <div style={{ marginTop: '12px', borderTop: '1px dashed #d1d5db', paddingTop: '10px' }}>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#374151', display: 'block' }}>Deseja cadastrar alguma Fruta neste café?</label>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button onClick={() => setPerguntaFruta(true)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaFruta ? '#047857' : '#e5e7eb', color: perguntaFruta ? '#fff' : '#374151' }}>Sim</button>
                  <button onClick={() => setPerguntaFruta(false)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaFruta === false ? '#ef4444' : '#e5e7eb', color: perguntaFruta === false ? '#fff' : '#374151' }}>Não</button>
                </div>

                {perguntaFruta && (
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                    <input placeholder="Qual fruta? (ex: Mamão)" value={nomeFruta} onChange={e => setNomeFruta(e.target.value)} style={{ flex: 1, padding: '5px', fontSize: '12px', borderRadius: '4px', border: '1px solid #d1d5db' }} />
                    <input placeholder="Quantidade? (ex: 1 Fatia)" value={qtdFruta} onChange={e => setQtdFruta(e.target.value)} style={{ flex: 1, padding: '5px', fontSize: '12px', borderRadius: '4px', border: '1px solid #d1d5db' }} />
                  </div>
                )}

                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#374151', display: 'block', marginTop: '10px' }}>Possui Aveia?</label>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button onClick={() => setPerguntaAveia(true)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaAveia ? '#047857' : '#e5e7eb', color: perguntaAveia ? '#fff' : '#374151' }}>Sim</button>
                  <button onClick={() => setPerguntaAveia(false)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaAveia === false ? '#ef4444' : '#e5e7eb', color: perguntaAveia === false ? '#fff' : '#374151' }}>Não</button>
                </div>

                {perguntaAveia && (
                  <input placeholder="Quantidade da aveia? (ex: 1 Colher de sopa)" value={qtdAveia} onChange={e => setQtdAveia(e.target.value)} style={{ width: '100%', padding: '5px', fontSize: '12px', borderRadius: '4px', border: '1px solid #d1d5db', marginTop: '6px' }} />
                )}
              </div>
            )}

            <button
              onClick={confirmarIngrediente}
              style={{ width: '100%', marginTop: '12px', padding: '10px', background: '#047857', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
            >
              + Confirmar e Salvar este Item na Refeição
            </button>
          </div>

          {/* CAMPO DE RECEITA OU OBSERVAÇÃO (OPCIONAL) */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#374151' }}>Receita Culinária ou Observações desta Refeição (Opcional):</label>
            <textarea
              placeholder="Ex: Bolo de caneca - Modo de preparo: 1) Misture tudo... 2) Micro-ondas por 2 min."
              value={receitaObsTemp}
              onChange={e => setReceitaObsTemp(e.target.value)}
              rows={3}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '12px', marginTop: '4px' }}
            />
          </div>

          {/* PERGUNTA FINAL DA OPÇÃO */}
          <div style={{ background: '#f3f4f6', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', textAlign: 'center' }}>
            <p style={{ margin: '0 0 10px 0', fontWeight: 'bold', fontSize: '13px', color: '#1f2937' }}>
              Deseja cadastrar OUTRA OPÇÃO para o {ETAPAS_REFEICOES[etapaIndice].titulo}?
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                onClick={() => finalizarOpcaoRefeicao(true)}
                disabled={ingredientesTemp.length === 0}
                style={{ padding: '10px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', opacity: ingredientesTemp.length === 0 ? 0.5 : 1 }}
              >
                Sim, Cadastrar Opção {opcaoNumero + 1}
              </button>
              <button
                onClick={() => finalizarOpcaoRefeicao(false)}
                disabled={ingredientesTemp.length === 0}
                style={{ padding: '10px 16px', background: '#047857', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', opacity: ingredientesTemp.length === 0 ? 0.5 : 1 }}
              >
                Não, ir para a próxima refeição ➔
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={iniciarCadastroGuiado}
          style={{ width: '100%', padding: '14px', background: '#047857', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '15px', marginBottom: '16px', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
        >
          ➕ Iniciar Cadastro Guiado ({DIAS_SEMANA.find(d => d.valor === diaSelecionado)?.nome})
        </button>
      )}

      {/* EXIBIÇÃO DA DIETA COMPLETA FORMATADA */}
      <div id="conteudo-dieta" style={{ background: '#fff', padding: '16px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', color: '#047857', borderBottom: '2px solid #047857', paddingBottom: '6px', marginTop: 0 }}>
          Dieta - {DIAS_SEMANA.find(d => d.valor === diaSelecionado)?.nome}
        </h2>

        {refeicoes.length === 0 ? (
          <p style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', margin: '30px 0' }}>
            Nenhuma dieta cadastrada para este dia ainda. Clique no botão acima para iniciar!
          </p>
        ) : (
          refeicoes.map((ref, iRef) => (
            <div key={iRef} style={{ marginBottom: '20px', borderBottom: '1px solid #f3f4f6', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '15px', color: '#111827', margin: '0 0 6px 0', fontWeight: 'bold' }}>
                  {ref.horario} - {ref.nome}
                </h3>
                <button
                  onClick={() => {
                    const confirmacao = confirm('Deseja excluir esta refeição?')
                    if (confirmacao) {
                      const filtradas = refeicoes.filter((_, idx) => idx !== iRef)
                      setRefeicoes(filtradas)
                      salvarDietaNoBanco(filtradas)
                    }
                  }}
                  style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '12px', cursor: 'pointer' }}
                >
                  Excluir
                </button>
              </div>

              {/* Lista de Alimentos Principais */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '13px', color: '#374151' }}>
                {ref.ingredientes.map((ing, iIng) => (
                  <div key={iIng}>
                    • <strong>{ing.nome}</strong> {ing.quantidade}
                  </div>
                ))}
              </div>

              {/* Lista de Substituições no Padrão Solicitado */}
              {ref.ingredientes.map((ing, iIng) => (
                ing.substituicoes.length > 0 && (
                  <div key={iIng} style={{ marginTop: '8px', fontSize: '12px', color: '#4b5563', paddingLeft: '8px', borderLeft: '2px solid #cbd5e1' }}>
                    <span style={{ fontWeight: 'bold', color: '#1f2937' }}>
                      - Opções de substituição para {ing.nome}:
                    </span>
                    <p style={{ margin: '2px 0 0 0', fontStyle: 'italic' }}>
                      {ing.substituicoes.map((sub, iSub) => (
                        <span key={iSub}>
                          {sub.nome} - {sub.quantidade}
                          {iSub < ing.substituicoes.length - 1 ? ' - ou - ' : ''}
                        </span>
                      ))}
                    </p>
                  </div>
                )
              ))}

              {/* Receita ou Observações Culinárias */}
              {ref.receitaOuObs && (
                <div style={{ marginTop: '10px', background: '#fffbe3', padding: '8px 12px', borderRadius: '6px', border: '1px solid #fef08a', fontSize: '12px', color: '#713f12' }}>
                  <strong>Observações / Receita:</strong>
                  <p style={{ margin: '4px 0 0 0', whiteSpace: 'pre-line' }}>{ref.receitaOuObs}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* BOTÃO DE EXPORTAÇÃO DE PDF */}
      <div style={{ marginTop: '14px' }}>
        <button
          onClick={gerardorPDF}
          disabled={refeicoes.length === 0}
          style={{ width: '100%', padding: '14px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', opacity: refeicoes.length === 0 ? 0.5 : 1 }}
        >
          📄 Baixar Dieta Completa em PDF
        </button>
      </div>

    </div>
  )
}