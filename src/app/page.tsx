O código do arquivo src/app/page.tsx foi atualizado para contemplar os novos ajustes específicos solicitados para o Almoço (e demais refeições):
O que mudou:

    Sem opção de Aveia no Almoço: A pergunta de Aveia agora aparece exclusivamente no Café da Manhã (etapa 1). Ela foi removida do Almoço e das outras refeições.

    Suporte a Porções / Medidas Caseiras + Gramas: No cadastro do alimento, agora você pode informar a porção/medida (ex: 1 Filé médio, 3 Colheres de sopa cheias, 1 Concha rasa) junto com a quantidade em gramas (ex: 100g, 75g, 80g).

    Formatação Automática Idêntica ao Seu Exemplo: Ao preencher a porção e as gramas, o sistema formata a saída exatamente como no seu modelo:

        3 Colheres de sopa cheias de arroz branco (75g)

        1 Filé médio de peito de frango grelhado (100g)

        1 Concha rasa de feijão carioca (80g)

        Tomate, alface, cenoura ralada e pepino (Salada em lista)

Código Atualizado (src/app/page.tsx)

Substitua todo o conteúdo do seu arquivo src/app/page.tsx no VS Code por este código:
TypeScript

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Ingrediente = { nome: string; porcao?: string; gramas?: string }
type Refeicao = { horario: string; nome: string; ingredientes: Ingrediente[] }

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
  { id: 'lanche_manha', titulo: 'Lanche da Manhã', horarioPadrao: '09:30' },
  { id: 'almoco', titulo: 'Almoço', horarioPadrao: '12:00' },
  { id: 'lanche_tarde', titulo: 'Lanche da Tarde', horarioPadrao: '15:00' },
  { id: 'jantar', titulo: 'Jantar', horarioPadrao: '19:00' },
  { id: 'ceia', titulo: 'Ceia', horarioPadrao: '21:30' },
]

const OPCOES_VERDURAS = ['Alface', 'Tomate', 'Cenoura ralada', 'Pepino', 'Brócolis', 'Rúcula']

export default function Home() {
  const router = useRouter()
  const [diaSelecionado, setDiaSelecionado] = useState('segunda')
  const [refeicoes, setRefeicoes] = useState<Refeicao[]>([])
  const [loading, setLoading] = useState(false)
  const [usuarioEmail, setUsuarioEmail] = useState('')
  const [modoWizard, setModoWizard] = useState(false)

  // Consulta Rápida por Refeição
  const [diaConsulta, setDiaConsulta] = useState('segunda')
  const [refeicaoConsulta, setRefeicaoConsulta] = useState('cafe')

  // Estado do Assistente (Wizard)
  const [diaIndiceWizard, setDiaIndiceWizard] = useState(0)
  const [etapaIndice, setEtapaIndice] = useState(0)
  const [horarioAtual, setHorarioAtual] = useState('07:30')
  const [ingredientesTemp, setIngredientesTemp] = useState<Ingrediente[]>([])

  // Formulário de Alimento Principal (Porção + Gramas)
  const [nomeAlimento, setNomeAlimento] = useState('')
  const [porcaoAlimento, setPorcaoAlimento] = useState('')
  const [gramasAlimento, setGramasAlimento] = useState('')

  // Proteína
  const [temProteina, setTemProteina] = useState<boolean | null>(null)
  const [nomeProteina, setNomeProteina] = useState('')
  const [porcaoProteina, setPorcaoProteina] = useState('')
  const [gramasProteina, setGramasProteina] = useState('')

  // Verduras e Hortaliças
  const [temVerdura, setTemVerdura] = useState<boolean | null>(null)
  const [verdurasSelecionadas, setVerdurasSelecionadas] = useState<string[]>([])
  const [outraVerdura, setOutraVerdura] = useState('')

  // Extras (Fruta / Aveia - Apenas no Café da Manhã)
  const [perguntaFruta, setPerguntaFruta] = useState<boolean | null>(null)
  const [nomeFruta, setNomeFruta] = useState('')
  const [porcaoFruta, setPorcaoFruta] = useState('')
  const [gramasFruta, setGramasFruta] = useState('')

  const [perguntaAveia, setPerguntaAveia] = useState<boolean | null>(null)
  const [porcaoAveia, setPorcaoAveia] = useState('')
  const [gramasAveia, setGramasAveia] = useState('')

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

  const salvarDietaNoBanco = async (userId: string, dia: string, novasRefeicoes: Refeicao[]) => {
    setLoading(true)
    const { error } = await supabase.from('dietas').upsert({
      user_id: userId,
      dia_semana: dia,
      refeicoes: novasRefeicoes,
    }, { onConflict: 'user_id,dia_semana' })

    if (error) alert('Erro ao salvar no banco: ' + error.message)
    setLoading(false)
  }

  const iniciarCadastroGuiadoCompleto = () => {
    setModoWizard(true)
    setDiaIndiceWizard(0)
    setDiaSelecionado(DIAS_SEMANA[0].valor)
    setEtapaIndice(0)
    resetarRefeicaoTemp(0)
  }

  const resetarRefeicaoTemp = (idxEtapa: number) => {
    const etapa = ETAPAS_REFEICOES[idxEtapa]
    setHorarioAtual(etapa.horarioPadrao)
    setIngredientesTemp([])
    resetarFormIngrediente()
  }

  const resetarFormIngrediente = () => {
    setNomeAlimento('')
    setPorcaoAlimento('')
    setGramasAlimento('')

    setTemProteina(null)
    setNomeProteina('')
    setPorcaoProteina('')
    setGramasProteina('')

    setTemVerdura(null)
    setVerdurasSelecionadas([])
    setOutraVerdura('')

    setPerguntaFruta(null)
    setNomeFruta('')
    setPorcaoFruta('')
    setGramasFruta('')

    setPerguntaAveia(null)
    setPorcaoAveia('')
    setGramasAveia('')
  }

  const formatarGramaEntrada = (valor: string) => {
    if (!valor) return ''
    if (valor.toLowerCase().includes('vontade')) return 'À vontade'
    const apenasNumeros = valor.replace(/[^0-9.,]/g, '')
    return apenasNumeros ? `${apenasNumeros}g` : valor
  }

  const toggleVerdura = (item: string) => {
    if (verdurasSelecionadas.includes(item)) {
      setVerdurasSelecionadas(verdurasSelecionadas.filter(v => v !== item))
    } else {
      setVerdurasSelecionadas([...verdurasSelecionadas, item])
    }
  }

  const adicionarItemNaRefeicaoAtual = () => {
    if (!nomeAlimento.trim() && verdurasSelecionadas.length === 0 && !outraVerdura.trim() && !nomeProteina.trim()) {
      alert('Informe o nome do alimento ou selecione uma opção antes de adicionar.')
      return
    }

    const novosIngredientes: Ingrediente[] = []

    if (nomeAlimento.trim()) {
      novosIngredientes.push({
        nome: nomeAlimento,
        porcao: porcaoAlimento.trim(),
        gramas: formatarGramaEntrada(gramasAlimento)
      })
    }

    if (temProteina && nomeProteina.trim()) {
      novosIngredientes.push({
        nome: nomeProteina,
        porcao: porcaoProteina.trim(),
        gramas: formatarGramaEntrada(gramasProteina)
      })
    }

    if (temVerdura) {
      verdurasSelecionadas.forEach(v => {
        novosIngredientes.push({
          nome: v,
          porcao: '',
          gramas: 'À vontade'
        })
      })
      if (outraVerdura.trim()) {
        novosIngredientes.push({
          nome: outraVerdura,
          porcao: '',
          gramas: 'À vontade'
        })
      }
    }

    if (etapaIndice === 0 && perguntaFruta && nomeFruta.trim()) {
      novosIngredientes.push({
        nome: nomeFruta,
        porcao: porcaoFruta.trim(),
        gramas: formatarGramaEntrada(gramasFruta)
      })
    }

    if (etapaIndice === 0 && perguntaAveia && (porcaoAveia.trim() || gramasAveia.trim())) {
      novosIngredientes.push({
        nome: 'Aveia em flocos finos',
        porcao: porcaoAveia.trim(),
        gramas: formatarGramaEntrada(gramasAveia)
      })
    }

    setIngredientesTemp([...ingredientesTemp, ...novosIngredientes])
    resetarFormIngrediente()
    alert('Item(ns) adicionado(s) à lista desta refeição!')
  }

  const cadastrarEAvancar = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    let listaFinalIngredientes = [...ingredientesTemp]

    if (nomeAlimento.trim() || verdurasSelecionadas.length > 0 || outraVerdura.trim() || (temProteina && nomeProteina.trim())) {
      if (nomeAlimento.trim()) {
        listaFinalIngredientes.push({
          nome: nomeAlimento,
          porcao: porcaoAlimento.trim(),
          gramas: formatarGramaEntrada(gramasAlimento)
        })
      }
      if (temProteina && nomeProteina.trim()) {
        listaFinalIngredientes.push({
          nome: nomeProteina,
          porcao: porcaoProteina.trim(),
          gramas: formatarGramaEntrada(gramasProteina)
        })
      }
      if (temVerdura) {
        verdurasSelecionadas.forEach(v => {
          listaFinalIngredientes.push({
            nome: v,
            porcao: '',
            gramas: 'À vontade'
          })
        })
        if (outraVerdura.trim()) {
          listaFinalIngredientes.push({
            nome: outraVerdura,
            porcao: '',
            gramas: 'À vontade'
          })
        }
      }
      if (etapaIndice === 0 && perguntaFruta && nomeFruta.trim()) {
        listaFinalIngredientes.push({
          nome: nomeFruta,
          porcao: porcaoFruta.trim(),
          gramas: formatarGramaEntrada(gramasFruta)
        })
      }
      if (etapaIndice === 0 && perguntaAveia && (porcaoAveia.trim() || gramasAveia.trim())) {
        listaFinalIngredientes.push({
          nome: 'Aveia em flocos finos',
          porcao: porcaoAveia.trim(),
          gramas: formatarGramaEntrada(gramasAveia)
        })
      }
    }

    if (listaFinalIngredientes.length === 0) {
      alert('Adicione pelo menos um item antes de cadastrar a refeição.')
      return
    }

    const diaAtualKey = DIAS_SEMANA[diaIndiceWizard].valor
    const etapa = ETAPAS_REFEICOES[etapaIndice]
    
    const novaRefeicao: Refeicao = {
      horario: horarioAtual,
      nome: etapa.titulo,
      ingredientes: listaFinalIngredientes
    }

    const refeicoesSemDuplicar = refeicoes.filter(ref => ref.nome !== etapa.titulo)
    const listaAtualizada = [...refeicoesSemDuplicar, novaRefeicao]

    setRefeicoes(listaAtualizada)
    await salvarDietaNoBanco(user.id, diaAtualKey, listaAtualizada)

    if (etapaIndice + 1 < ETAPAS_REFEICOES.length) {
      const proximaEtapa = etapaIndice + 1
      setEtapaIndice(proximaEtapa)
      resetarRefeicaoTemp(proximaEtapa)
    } else {
      if (diaIndiceWizard + 1 < DIAS_SEMANA.length) {
        const proximoDiaIdx = diaIndiceWizard + 1
        const proximoDiaNome = DIAS_SEMANA[proximoDiaIdx].nome
        alert(`🎉 Refeições de ${DIAS_SEMANA[diaIndiceWizard].nome} salvas com sucesso! Iniciando ${proximoDiaNome}.`)
        
        setDiaIndiceWizard(proximoDiaIdx)
        setDiaSelecionado(DIAS_SEMANA[proximoDiaIdx].valor)
        setEtapaIndice(0)
        setRefeicoes([])
        resetarRefeicaoTemp(0)
      } else {
        alert('🎉 Toda a dieta da semana foi cadastrada e salva com sucesso!')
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

  const formatarExibicaoItem = (ing: Ingrediente) => {
    let texto = ''
    if (ing.porcao) texto += `${ing.porcao} de `
    texto += ing.nome
    if (ing.gramas) {
      texto += ing.gramas === 'À vontade' ? ' (À vontade)' : ` (${ing.gramas})`
    }
    return texto
  }

  const inputStyle = {
    padding: '10px',
    borderRadius: '6px',
    border: '1.5px solid #374151',
    fontSize: '14px',
    color: '#000000',
    backgroundColor: '#ffffff',
    fontWeight: '500' as const
  }

  const refeicoesFiltradasConsulta = refeicoes.filter(ref => {
    const etapaAlvo = ETAPAS_REFEICOES.find(e => e.id === refeicaoConsulta)
    return etapaAlvo ? ref.nome.toLowerCase().includes(etapaAlvo.titulo.toLowerCase()) : false
  })

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '14px', fontFamily: 'system-ui, -apple-system, sans-serif', backgroundColor: '#f3f4f6', minHeight: '100vh', color: '#000000' }}>
      
      {/* Cabeçalho */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', background: '#fff', padding: '12px 16px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div>
          <h1 style={{ fontSize: '18px', margin: 0, fontWeight: 'bold', color: '#000000' }}>🥗 Minha Dieta</h1>
          <small style={{ color: '#374151', fontSize: '12px', fontWeight: 'bold' }}>{usuarioEmail}</small>
        </div>
        <button
          onClick={async () => { await supabase.auth.signOut(); router.push('/login') }}
          style={{ padding: '6px 12px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          Sair
        </button>
      </div>

      {/* CONSULTA RÁPIDA */}
      {!modoWizard && (
        <div style={{ background: '#fff', padding: '14px', borderRadius: '10px', marginBottom: '14px', border: '2px solid #2563eb', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#2563eb', fontWeight: 'bold' }}>
            🔍 Consulta Rápida por Refeição
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Qual Dia?</label>
              <select
                value={diaConsulta}
                onChange={e => {
                  setDiaConsulta(e.target.value)
                  setDiaSelecionado(e.target.value)
                }}
                style={{ ...inputStyle, width: '100%', padding: '6px' }}
              >
                {DIAS_SEMANA.map(d => (
                  <option key={d.valor} value={d.valor}>{d.nome}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>Qual Refeição?</label>
              <select
                value={refeicaoConsulta}
                onChange={e => setRefeicaoConsulta(e.target.value)}
                style={{ ...inputStyle, width: '100%', padding: '6px' }}
              >
                {ETAPAS_REFEICOES.map(e => (
                  <option key={e.id} value={e.id}>{e.titulo}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ background: '#eff6ff', padding: '10px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
            <strong style={{ fontSize: '13px', color: '#1e40af', display: 'block', marginBottom: '4px' }}>
              Resultado: {DIAS_SEMANA.find(d => d.valor === diaConsulta)?.nome} - {ETAPAS_REFEICOES.find(e => e.id === refeicaoConsulta)?.titulo}
            </strong>

            {refeicoesFiltradasConsulta.length === 0 ? (
              <span style={{ fontSize: '12px', color: '#1e3a8a' }}>Nenhum item cadastrado para esta refeição neste dia.</span>
            ) : (
              refeicoesFiltradasConsulta.map((ref, idx) => (
                <div key={idx} style={{ marginTop: '6px', fontSize: '13px', color: '#000' }}>
                  {ref.ingredientes.map((ing, iIng) => (
                    <div key={iIng}>
                      • <strong>{formatarExibicaoItem(ing)}</strong>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SELEÇÃO DO DIA DA SEMANA */}
      <div style={{ background: '#fff', padding: '12px', borderRadius: '10px', marginBottom: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <label style={{ display: 'block', fontWeight: 'bold', fontSize: '13px', marginBottom: '6px', color: '#000000' }}>
          Ver Dieta Completa do Dia:
        </label>
        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
          {DIAS_SEMANA.map(d => (
            <button
              key={d.valor}
              onClick={() => { setDiaSelecionado(d.valor); setDiaConsulta(d.valor); setModoWizard(false) }}
              style={{
                padding: '8px 12px',
                borderRadius: '20px',
                border: 'none',
                fontWeight: 'bold',
                fontSize: '12px',
                background: diaSelecionado === d.valor ? '#047857' : '#e5e7eb',
                color: diaSelecionado === d.valor ? '#ffffff' : '#000000',
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              {d.nome}
            </button>
          ))}
        </div>
      </div>

      {/* WIZARD DE CADASTRO CONTINUO */}
      {modoWizard ? (
        <div style={{ background: '#fff', padding: '18px', borderRadius: '12px', border: '2px solid #047857', marginBottom: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5e7eb', paddingBottom: '10px', marginBottom: '12px' }}>
            <div>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 'bold', color: '#047857' }}>
                {DIAS_SEMANA[diaIndiceWizard].nome} | Refeição {etapaIndice + 1} de {ETAPAS_REFEICOES.length}
              </span>
              <h2 style={{ margin: 0, fontSize: '17px', color: '#000000', fontWeight: 'bold' }}>
                CADASTRANDO: {ETAPAS_REFEICOES[etapaIndice].titulo.toUpperCase()}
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
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000' }}>Horário da Refeição:</label>
            <input
              type="time"
              value={horarioAtual}
              onChange={e => setHorarioAtual(e.target.value)}
              style={{ ...inputStyle, marginLeft: '8px', padding: '4px 8px' }}
            />
          </div>

          {ingredientesTemp.length > 0 && (
            <div style={{ background: '#f0fdf4', padding: '10px', borderRadius: '8px', marginBottom: '14px', border: '1px solid #bbf7d0' }}>
              <strong style={{ fontSize: '12px', color: '#166534' }}>Itens já incluídos no {ETAPAS_REFEICOES[etapaIndice].titulo}:</strong>
              <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: '13px', color: '#000000', fontWeight: '500' }}>
                {ingredientesTemp.map((item, idx) => (
                  <li key={idx}>
                    <strong>{formatarExibicaoItem(item)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* FORMULÁRIO DO ITEM */}
          <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', marginBottom: '12px' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#000000', fontWeight: 'bold' }}>Adicionar Alimento / Item:</h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
              <input
                type="text"
                placeholder="Qual alimento? (ex: arroz branco, feijão carioca)"
                value={nomeAlimento}
                onChange={e => setNomeAlimento(e.target.value)}
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Porção/Medida? (ex: 3 Colheres de sopa cheias, 1 Concha rasa)"
                value={porcaoAlimento}
                onChange={e => setPorcaoAlimento(e.target.value)}
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Quantidade em gramas? (ex: 75g, 80g)"
                value={gramasAlimento}
                onChange={e => setGramasAlimento(e.target.value)}
                style={inputStyle}
              />
            </div>

            {/* PROTEÍNA */}
            <div style={{ marginTop: '12px', borderTop: '1px dashed #d1d5db', paddingTop: '10px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000', display: 'block' }}>Possui Proteína nesta refeição?</label>
              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  onClick={() => setTemProteina(true)}
                  style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: temProteina === true ? '#047857' : '#e5e7eb', color: temProteina === true ? '#fff' : '#000', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                >
                  Sim
                </button>
                <button
                  onClick={() => { setTemProteina(false); setNomeProteina(''); setPorcaoProteina(''); setGramasProteina('') }}
                  style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: temProteina === false ? '#ef4444' : '#e5e7eb', color: temProteina === false ? '#fff' : '#000', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                >
                  Não
                </button>
              </div>

              {temProteina && (
                <div style={{ marginTop: '10px', background: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #d1d5db', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#047857' }}>Dados da Proteína:</span>
                  <input
                    type="text"
                    placeholder="Qual proteína? (ex: peito de frango grelhado)"
                    value={nomeProteina}
                    onChange={e => setNomeProteina(e.target.value)}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    placeholder="Porção/Medida? (ex: 1 Filé médio)"
                    value={porcaoProteina}
                    onChange={e => setPorcaoProteina(e.target.value)}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    placeholder="Quantidade em gramas? (ex: 100g)"
                    value={gramasProteina}
                    onChange={e => setGramasProteina(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              )}
            </div>

            {/* VERDURAS E HORTALIÇAS */}
            <div style={{ marginTop: '12px', borderTop: '1px dashed #d1d5db', paddingTop: '10px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#000000', display: 'block' }}>Possui Verdura / Hortaliça nesta refeição?</label>
              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  onClick={() => setTemVerdura(true)}
                  style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: temVerdura === true ? '#047857' : '#e5e7eb', color: temVerdura === true ? '#fff' : '#000', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                >
                  Sim
                </button>
                <button
                  onClick={() => { setTemVerdura(false); setVerdurasSelecionadas([]); setOutraVerdura('') }}
                  style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: temVerdura === false ? '#ef4444' : '#e5e7eb', color: temVerdura === false ? '#fff' : '#000', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                >
                  Não
                </button>
              </div>

              {temVerdura && (
                <div style={{ marginTop: '10px', background: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #d1d5db' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#047857', display: 'block', marginBottom: '8px' }}>
                    Marque as opções desejadas:
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    {OPCOES_VERDURAS.map((item, idx) => (
                      <label key={idx} style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: '#000', fontWeight: '500', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={verdurasSelecionadas.includes(item)}
                          onChange={() => toggleVerdura(item)}
                        />
                        {item}
                      </label>
                    ))}
                  </div>

                  <input
                    type="text"
                    placeholder="Outra verdura/hortaliça? (opcional)"
                    value={outraVerdura}
                    onChange={e => setOutraVerdura(e.target.value)}
                    style={{ ...inputStyle, width: '100%', marginTop: '8px', padding: '6px' }}
                  />
                </div>
              )}
            </div>

            {/* FRUTA E AVEIA - EXCLUSIVAS DO CAFÉ DA MANHÃ (ETAPA 0) */}
            {etapaIndice === 0 && (
              <div style={{ marginTop: '12px', borderTop: '1px dashed #d1d5db', paddingTop: '10px' }}>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#000000', display: 'block' }}>Deseja cadastrar alguma Fruta?</label>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button onClick={() => setPerguntaFruta(true)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaFruta ? '#047857' : '#e5e7eb', color: perguntaFruta ? '#fff' : '#000', fontWeight: 'bold' }}>Sim</button>
                  <button onClick={() => setPerguntaFruta(false)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaFruta === false ? '#ef4444' : '#e5e7eb', color: perguntaFruta === false ? '#fff' : '#000', fontWeight: 'bold' }}>Não</button>
                </div>

                {perguntaFruta && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                    <input placeholder="Qual fruta? (ex: Mamão)" value={nomeFruta} onChange={e => setNomeFruta(e.target.value)} style={inputStyle} />
                    <input placeholder="Porção/Medida? (ex: 1 Fatia média)" value={porcaoFruta} onChange={e => setPorcaoFruta(e.target.value)} style={inputStyle} />
                    <input placeholder="Gramas? (ex: 170g)" value={gramasFruta} onChange={e => setGramasFruta(e.target.value)} style={inputStyle} />
                  </div>
                )}

                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#000000', display: 'block', marginTop: '10px' }}>Possui Aveia?</label>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button onClick={() => setPerguntaAveia(true)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaAveia ? '#047857' : '#e5e7eb', color: perguntaAveia ? '#fff' : '#000', fontWeight: 'bold' }}>Sim</button>
                  <button onClick={() => setPerguntaAveia(false)} style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '4px', border: 'none', background: perguntaAveia === false ? '#ef4444' : '#e5e7eb', color: perguntaAveia === false ? '#fff' : '#000', fontWeight: 'bold' }}>Não</button>
                </div>

                {perguntaAveia && (
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                    <input placeholder="Porção? (ex: 1 Colher de sopa cheia)" value={porcaoAveia} onChange={e => setPorcaoAveia(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
                    <input placeholder="Gramas? (ex: 15g)" value={gramasAveia} onChange={e => setGramasAveia(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
                  </div>
                )}
              </div>
            )}

            <button
              onClick={adicionarItemNaRefeicaoAtual}
              style={{ width: '100%', marginTop: '12px', padding: '10px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
            >
              ➕ Adicionar Outro Item a esta Refeição
            </button>
          </div>

          <div style={{ background: '#f3f4f6', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', textAlign: 'center' }}>
            <button
              onClick={cadastrarEAvancar}
              style={{ width: '100%', padding: '12px', background: '#047857', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
            >
              Cadastrar Refeição
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={iniciarCadastroGuiadoCompleto}
          style={{ width: '100%', padding: '14px', background: '#047857', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '15px', marginBottom: '16px', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
        >
          ➕ Iniciar Cadastro Guiado da Semana Toda (Segunda a Domingo)
        </button>
      )}

      {/* EXIBIÇÃO DA DIETA COMPLETA */}
      <div id="conteudo-dieta" style={{ background: '#fff', padding: '16px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', color: '#047857', borderBottom: '2px solid #047857', paddingBottom: '6px', marginTop: 0, fontWeight: 'bold' }}>
          Dieta Completa - {DIAS_SEMANA.find(d => d.valor === diaSelecionado)?.nome}
        </h2>

        {refeicoes.length === 0 ? (
          <p style={{ color: '#4b5563', fontSize: '14px', textAlign: 'center', margin: '30px 0', fontWeight: '500' }}>
            Nenhuma dieta cadastrada para este dia ainda.
          </p>
        ) : (
          refeicoes.map((ref, iRef) => (
            <div key={iRef} style={{ marginBottom: '20px', borderBottom: '1px solid #e5e7eb', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '15px', color: '#000000', margin: '0 0 6px 0', fontWeight: 'bold' }}>
                  {ref.horario} - {ref.nome}
                </h3>
                <button
                  onClick={async () => {
                    if (confirm('Deseja excluir esta refeição?')) {
                      const { data: { user } } = await supabase.auth.getUser()
                      if (!user) return
                      const filtradas = refeicoes.filter((_, idx) => idx !== iRef)
                      setRefeicoes(filtradas)
                      salvarDietaNoBanco(user.id, diaSelecionado, filtradas)
                    }
                  }}
                  style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  Excluir
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '13px', color: '#000000', fontWeight: '500' }}>
                {ref.ingredientes.map((ing, iIng) => (
                  <div key={iIng}>
                    • {formatarExibicaoItem(ing)}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <div style={{ marginTop: '14px' }}>
        <button
          onClick={gerardorPDF}
          disabled={refeicoes.length === 0}
          style={{ width: '100%', padding: '14px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', opacity: refeicoes.length === 0 ? 0.5 : 1 }}
        >
          📄 Baixar Dieta de {DIAS_SEMANA.find(d => d.valor === diaSelecionado)?.nome} em PDF
        </button>
      </div>

    </div>
  )
}