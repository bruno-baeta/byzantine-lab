import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Background,
  Handle,
  Position,
  ReactFlow,
} from '@xyflow/react';
import {
  AlertTriangle,
  BadgeCheck,
  Blocks,
  Clock3,
  Coins,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  StepForward,
} from 'lucide-react';
import '@xyflow/react/dist/style.css';
import './styles.css';

const scenarioSteps = [
  {
    id: 't0',
    label: 't0',
    title: 'Rede estável',
    subtitle: 'Todos veem os mesmos blocos.',
    active: ['honestMiner', 'nodeA', 'nodeB', 'merchant'],
    publicChain: ['100', '101'],
    privateChain: [],
    merchantState: 'Aguardando',
    attackerState: 'Observando',
    metric: 'sem conflito',
    result: 'A rede ainda não viu nenhum gasto duplo.',
    happened: 'A rede pública está em um estado comum: 100 → 101.',
    why: 'Esse é o ponto de partida. Ainda não há bloco secreto nem pagamento ao comerciante.',
    risk: 'Baixo',
    riskLevel: 0,
    confirmations: '-',
    privateActive: 'não',
    reorgState: 'não',
    action: 'Rede estável',
  },
  {
    id: 't1',
    label: 't1',
    title: 'Bloco oculto',
    subtitle: 'O atacante cria 102A e não mostra para ninguém.',
    active: ['attacker', 'privateBlock'],
    publicChain: ['100', '101'],
    privateChain: ['102A'],
    merchantState: 'Sem alerta',
    attackerState: 'Ocultando 102A',
    metric: '1 bloco oculto',
    result: '102A é um bloco secreto que favorece o atacante.',
    happened: 'O atacante minerou 102A, mas não propagou esse bloco.',
    why: 'A rede pública continua vendo apenas 100 → 101, enquanto o atacante guarda uma alternativa.',
    risk: 'Médio',
    riskLevel: 1,
    confirmations: '-',
    privateActive: 'sim',
    reorgState: 'não',
    action: 'Atacante minera 102A em segredo',
  },
  {
    id: 't2',
    label: 't2',
    title: 'Pagamento enviado',
    subtitle: 'TX-M é o pagamento enviado ao comerciante.',
    active: ['attacker', 'merchant', 'txMerchant'],
    publicChain: ['100', '101', 'TX-M'],
    privateChain: ['102A'],
    merchantState: 'Recebe pagamento',
    attackerState: 'Gasto duplo',
    metric: 'pagamento visível',
    result: 'TX-M significa “transação do comerciante”. Ela paga a loja.',
    happened: 'O atacante envia TX-M para o comerciante.',
    why: 'TX-M parece válida para a loja, mas conflita com a história escondida em 102A.',
    risk: 'Alto',
    riskLevel: 2,
    confirmations: '0',
    privateActive: 'sim',
    reorgState: 'não',
    action: 'Atacante envia TX-M ao comerciante',
  },
  {
    id: 't3',
    label: 't3',
    title: 'Aceite cedo',
    subtitle: 'A loja aceita antes de esperar confirmações.',
    active: ['merchant', 'txMerchant'],
    publicChain: ['100', '101', 'TX-M'],
    privateChain: ['102A'],
    merchantState: 'Entregou',
    attackerState: 'Esperando',
    metric: '0 confirmações',
    result: 'Sem confirmações, a compra ainda pode desaparecer da cadeia.',
    happened: 'O comerciante aceita o pagamento com 0 confirmações.',
    why: 'Esse é o erro operacional: a loja age antes da transação estar protegida por blocos posteriores.',
    risk: 'Crítico',
    riskLevel: 3,
    confirmations: '0',
    privateActive: 'sim',
    reorgState: 'pendente',
    action: 'Comerciante aceita com 0 confirmações',
  },
  {
    id: 't4',
    label: 't4',
    title: 'Bloco revelado',
    subtitle: 'O atacante mostra 102A depois da entrega.',
    active: ['attacker', 'privateBlock', 'nodeA', 'nodeB'],
    publicChain: ['100', '101', 'TX-M'],
    privateChain: ['102A'],
    merchantState: 'Em risco',
    attackerState: 'Publica 102A',
    metric: 'histórias competindo',
    result: 'Agora a rede compara a cadeia pública com o bloco oculto.',
    happened: 'Depois da entrega, o atacante publica 102A.',
    why: 'A rede passa a enxergar duas histórias para a mesma altura: TX-M ou 102A.',
    risk: 'Crítico',
    riskLevel: 3,
    confirmations: '0',
    privateActive: 'sim',
    reorgState: 'pendente',
    action: 'Atacante publica o bloco privado',
  },
  {
    id: 't5',
    label: 't5',
    title: 'Compra invalidada',
    subtitle: 'A cadeia troca TX-M por 102A.',
    active: ['nodeA', 'nodeB', 'merchant', 'privateBlock'],
    publicChain: ['100', '101', '102A'],
    privateChain: [],
    merchantState: 'Sem pagamento',
    attackerState: 'Moedas salvas',
    metric: 'ataque concluído',
    result: 'A compra some da história válida. O comerciante fica sem receber.',
    happened: 'A cadeia final troca TX-M por 102A.',
    why: 'TX-M não fica no histórico válido; o comerciante entregou o produto sem receber na cadeia final.',
    risk: 'Concluído',
    riskLevel: 4,
    confirmations: '0',
    privateActive: 'não',
    reorgState: 'sim',
    action: 'Rede reorganiza e remove TX-M',
  },
];

function LabNode({ data }) {
  return (
    <div className={`lab-node ${data.kind} ${data.active ? 'is-active' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <div className="node-icon">{data.icon}</div>
      <div>
        <strong>{data.label}</strong>
        <span>{data.status}</span>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { lab: LabNode };

const baseNodes = [
  {
    id: 'attacker',
    type: 'lab',
    position: { x: 95, y: 405 },
    data: { kind: 'attacker', label: 'Nó atacante', icon: <ShieldAlert size={22} /> },
  },
  {
    id: 'honestMiner',
    type: 'lab',
    position: { x: 105, y: 105 },
    data: { kind: 'miner', label: 'Minerador honesto', icon: <BadgeCheck size={22} /> },
  },
  {
    id: 'nodeA',
    type: 'lab',
    position: { x: 390, y: 105 },
    data: { kind: 'honest', label: 'Nó A', icon: <Blocks size={22} /> },
  },
  {
    id: 'nodeB',
    type: 'lab',
    position: { x: 675, y: 105 },
    data: { kind: 'honest', label: 'Nó B', icon: <Blocks size={22} /> },
  },
  {
    id: 'merchant',
    type: 'lab',
    position: { x: 970, y: 105 },
    data: { kind: 'merchant', label: 'Comerciante', icon: <Coins size={22} /> },
  },
  {
    id: 'privateBlock',
    type: 'lab',
    position: { x: 380, y: 405 },
    data: { kind: 'private', label: 'Bloco 102A', icon: <EyeOff size={22} /> },
  },
  {
    id: 'txMerchant',
    type: 'lab',
    position: { x: 675, y: 405 },
    data: { kind: 'transaction', label: 'TX-M', icon: <Clock3 size={22} /> },
  },
];

const baseEdges = [
  { id: 'e-miner-a', source: 'honestMiner', target: 'nodeA', type: 'smoothstep' },
  { id: 'e-a-b', source: 'nodeA', target: 'nodeB', type: 'smoothstep' },
  { id: 'e-b-merchant', source: 'nodeB', target: 'merchant', type: 'smoothstep' },
  { id: 'e-attacker-private', source: 'attacker', target: 'privateBlock', type: 'smoothstep' },
  { id: 'e-private-node', source: 'privateBlock', target: 'nodeB', type: 'smoothstep' },
  { id: 'e-attacker-merchant', source: 'attacker', target: 'merchant', type: 'smoothstep' },
  { id: 'e-tx-merchant', source: 'txMerchant', target: 'merchant', type: 'smoothstep' },
];

function ChainView({ title, blocks, privateLane }) {
  return (
    <div className={`chain-view ${privateLane ? 'private' : 'public'}`}>
      <span>{title}</span>
      <div className="chain-row">
        {blocks.length === 0 ? (
          <em>sem bloco privado ativo</em>
        ) : (
          blocks.map((block) => <b key={block}>{block}</b>)
        )}
      </div>
    </div>
  );
}

function App() {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const step = scenarioSteps[stepIndex];

  React.useEffect(() => {
    if (!playing) return undefined;
    const id = window.setInterval(() => {
      setStepIndex((value) => (value + 1) % scenarioSteps.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [playing]);

  const nodes = useMemo(
    () =>
      baseNodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          active: step.active.includes(node.id),
          riskLevel: step.riskLevel,
          status:
            node.id === 'attacker'
              ? step.attackerState
              : node.id === 'merchant'
                ? step.merchantState
                : node.id === 'privateBlock'
                  ? step.privateChain.length
                    ? 'retido pelo atacante'
                    : 'sem fork ativo'
                  : node.id === 'txMerchant'
                    ? stepIndex >= 2
                      ? 'pagamento da loja'
                      : 'não enviada'
                    : 'honesto',
        },
      })),
    [step, stepIndex],
  );

  const edges = useMemo(() => {
    const visible = new Set(['e-miner-a', 'e-a-b', 'e-b-merchant']);
    if (stepIndex >= 1 && stepIndex <= 4) visible.add('e-attacker-private');
    if (stepIndex >= 4) visible.add('e-private-node');
    if (stepIndex >= 2 && stepIndex <= 3) visible.add('e-attacker-merchant');
    if (stepIndex >= 2) visible.add('e-tx-merchant');

    return baseEdges
      .filter((edge) => visible.has(edge.id))
      .map((edge) => ({
        ...edge,
        animated: edge.id !== 'e-miner-a' && edge.id !== 'e-a-b' && edge.id !== 'e-b-merchant',
        style: {
          stroke:
            edge.id.includes('private') || edge.id === 'e-private-node'
              ? '#a78bfa'
              : edge.id.includes('tx') || edge.id.includes('merchant')
                ? '#f4c96f'
                : '#5f7ea8',
          strokeWidth: edge.animated ? 3.5 : 2,
        },
      }));
  }, [stepIndex]);

  const go = (direction) => {
    setStepIndex((value) => (value + direction + scenarioSteps.length) % scenarioSteps.length);
  };

  return (
    <main className="app-shell">
      <section className="flow-panel">
        <div className="flow-header">
          <div>
            <span>{step.label}</span>
            <h2>{step.title}</h2>
            <p>{step.subtitle}</p>
          </div>
          <div className="metric">
            <strong>{step.metric}</strong>
            <span>estado atual</span>
          </div>
        </div>

        <div className="flow-canvas">
          <div className="lane-caption public-lane">Rede pública</div>
          <div className="lane-caption private-lane-caption">Ataque privado</div>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.55}
            maxZoom={1.5}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
          >
            <Background color="rgba(148, 163, 184, 0.12)" gap={36} size={0.6} />
          </ReactFlow>
        </div>
      </section>

      <aside className="explain-panel">
        <section>
          <span>Explicação</span>
          <h3>{step.title}</h3>
          <p>{step.happened}</p>
        </section>

        <section>
          <span>Por que importa</span>
          <p>{step.why}</p>
        </section>

        <section className={`risk-card risk-${step.riskLevel}`}>
          <span>Risco atual</span>
          <strong>{step.risk}</strong>
          <div className="risk-meter" aria-label={`Risco ${step.risk}`}>
            {[0, 1, 2, 3].map((level) => (
              <i className={level < step.riskLevel ? 'on' : ''} key={level} />
            ))}
          </div>
        </section>

        <section className="glossary">
          <span>Legenda</span>
          <dl>
            <div>
              <dt>TX-M</dt>
              <dd>Pagamento para o comerciante.</dd>
            </div>
            <div>
              <dt>102A</dt>
              <dd>Bloco privado do atacante.</dd>
            </div>
          </dl>
        </section>

        <section className="chain-stack">
          <ChainView title="Blockchain pública" blocks={step.publicChain} />
          <ChainView title="Cadeia privada" blocks={step.privateChain} privateLane />
        </section>

        <section className="state-grid">
          <article>
            <span>Confirmações TX-M</span>
            <strong>{step.confirmations}</strong>
          </article>
          <article>
            <span>Bloco privado ativo</span>
            <strong>{step.privateActive}</strong>
          </article>
          <article>
            <span>Rede reorganizada</span>
            <strong>{step.reorgState}</strong>
          </article>
        </section>
      </aside>

      <footer className="timeline">
        <div className="player">
          <button type="button" onClick={() => go(-1)} aria-label="Voltar">
            <StepForward className="flip" size={18} />
          </button>
          <button className="primary" type="button" onClick={() => setPlaying((value) => !value)}>
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Avançar">
            <StepForward size={18} />
          </button>
          <button type="button" onClick={() => setStepIndex(0)} aria-label="Reiniciar">
            <RotateCcw size={18} />
          </button>
        </div>

        <div className="timeline-track">
          {scenarioSteps.map((item, index) => (
            <button
              className={index === stepIndex ? 'active' : ''}
              key={item.id}
              type="button"
              onClick={() => setStepIndex(index)}
            >
              <span>{item.label.toUpperCase()}</span>
              <strong>{item.action}</strong>
            </button>
          ))}
        </div>
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
