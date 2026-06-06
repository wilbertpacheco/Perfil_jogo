// Configurações
const PLANILHA_ID = "12P7uOMVzE8OKkxWlR5qzJB-ua0tq9ZSUzryck7YcK-I";
const URL_PLANILHA = `https://docs.google.com/spreadsheets/d/${PLANILHA_ID}/gviz/tq?tqx=out:csv`;
const MAX_DICAS = 10;
const PONTUACAO_BASE = 11;

// Variáveis do Jogo
let todasCartas = [];
let cartasDisponiveis = [];
let jogadores = [];
let jogadorAtualIndex = 0;
let pontuacao = {};
let cartaAtual = null;
let dicasReveladas = 0;
let modoJogo = 'rodadas'; // 'rodadas' ou 'unico-leitor'

// Elementos DOM
const modalVencedor = document.querySelector('.modal-vencedor');
const opcoesVencedor = document.getElementById('opcoes-vencedor');
const loadingScreen = document.getElementById('loading');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    // Esconder tela de carregamento após 1s (simulação)
    setTimeout(() => {
        loadingScreen.style.opacity = '0';
        setTimeout(() => loadingScreen.style.display = 'none', 300);
    }, 1000);
    
    carregarDados();
    document.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') adicionarJogador();
    });
});

// Sistema de Armazenamento
function carregarDados() {
    const dadosSalvos = localStorage.getItem('jogoPerfilDados');
    if (dadosSalvos) {
        try {
            const dados = JSON.parse(dadosSalvos);
            jogadores = dados.jogadores || [];
            pontuacao = dados.pontuacao || {};
            cartasDisponiveis = dados.cartasDisponiveis || [];
            modoJogo = dados.modoJogo || 'rodadas';
            
            if (jogadores.length > 0) {
                // Selecionar o modo correto no radio button
                document.querySelector(`input[name="modo"][value="${modoJogo}"]`).checked = true;
                
                atualizarListaJogadores();
                
                if (confirm('Deseja continuar o jogo salvo?')) {
                    iniciarRodada();
                } else {
                    novoJogo();
                }
            }
        } catch (e) {
            console.error("Erro ao carregar dados salvos:", e);
            limparDados();
        }
    }
}

function salvarDados() {
    const dadosParaSalvar = {
        jogadores,
        pontuacao,
        cartasDisponiveis,
        modoJogo,
        ultimaAtualizacao: new Date().toISOString()
    };
    try {
        localStorage.setItem('jogoPerfilDados', JSON.stringify(dadosParaSalvar));
    } catch (e) {
        console.error("Erro ao salvar dados:", e);
    }
}

function limparDados() {
    localStorage.removeItem('jogoPerfilDados');
}

// Funções do Jogo
function adicionarJogador() {
    const input = document.querySelector('.jogador-nome');
    const nome = input.value.trim();

    if (nome && !jogadores.includes(nome)) {
        jogadores.push(nome);
        pontuacao[nome] = pontuacao[nome] || 0;
        input.value = '';
        atualizarListaJogadores();
        salvarDados();
        input.focus();
    } else if (!nome) {
        alert("Por favor, digite um nome válido!");
    } else {
        alert("Jogador com este nome já existe!");
    }
}

function atualizarListaJogadores() {
    const lista = document.getElementById('lista-jogadores');
    lista.innerHTML = jogadores.map(jogador => 
        `<div role="listitem">• ${jogador} (${pontuacao[jogador] || 0} pontos)</div>`
    ).join('');
}

async function iniciarJogo() {
    if (jogadores.length < 2) {
        alert("Adicione pelo menos 2 jogadores!");
        return;
    }

    // Obter modo selecionado
    modoJogo = document.querySelector('input[name="modo"]:checked').value;

    try {
        loadingScreen.style.display = 'flex';
        loadingScreen.style.opacity = '1';
        
        const response = await fetch(URL_PLANILHA);
        if (!response.ok) throw new Error("Falha ao carregar planilha");
        
        const csv = await response.text();
        const linhas = csv.split('\n').slice(1);
        
        // Processar CSV com tratamento de erros
        const linhasValidas = linhas.filter(linha => {
            const cols = linha.split('"').join('').split(',');
            return cols.length >= 3 && cols[0].trim() && cols[1].trim();
        });

        if (linhasValidas.length === 0) {
            throw new Error("Planilha vazia ou formato inválido");
        }

        todasCartas = linhasValidas.map(linha => {
            const cols = linha.split('"').join('').split(',');
            return {
                palavra: cols[0].trim(),
                categoria: cols[1].trim(),
                dicas: cols.slice(2, 2 + MAX_DICAS)
                    .map(d => d.trim())
                    .filter(d => d)
            };
        }).filter(carta => carta.dicas.length > 0);

        cartasDisponiveis = [...todasCartas];
        salvarDados();
        iniciarRodada();
    } catch (error) {
        console.error("Erro ao carregar cartas:", error);
        // Fallback offline
        todasCartas = [
            {
                palavra: "GATO",
                categoria: "ANIMAL",
                dicas: ["Mia", "Tem bigodes", "Caça ratos", "Ronrona", "Tem 7 vidas"]
            },
            {
                palavra: "CACHORRO",
                categoria: "ANIMAL",
                dicas: ["Late", "Melhor amigo do homem", "Tem olfato aguçado", "Gosta de ossos"]
            },
            {
                palavra: "BRASIL",
                categoria: "PAÍS",
                dicas: ["Maior país da América do Sul", "Fala português", "Tem o Rio Amazonas", "Carnaval"]
            }
        ];
        cartasDisponiveis = [...todasCartas];
        iniciarRodada();
    } finally {
        loadingScreen.style.opacity = '0';
        setTimeout(() => loadingScreen.style.display = 'none', 300);
    }
}

function iniciarRodada() {
    if (cartasDisponiveis.length === 0) {
        cartasDisponiveis = [...todasCartas];
        alert("Todas as cartas foram usadas! Reiniciando o baralho.");
    }

    // Selecionar carta aleatória
    const randomIndex = Math.floor(Math.random() * cartasDisponiveis.length);
    cartaAtual = cartasDisponiveis.splice(randomIndex, 1)[0];
    dicasReveladas = 0;

    // Atualizar UI
    document.getElementById('titulo-palavra').textContent = cartaAtual.palavra;
    document.getElementById('categoria').textContent = 
        cartaAtual.categoria ? `Categoria: ${cartaAtual.categoria}` : '';
    
    // Definir texto do leitor conforme o modo
    const textoLeitor = modoJogo === 'unico-leitor' 
        ? `Leitor: ${jogadores[jogadorAtualIndex]}` 
        : `Vez de: ${jogadores[jogadorAtualIndex]}`;
    
    document.getElementById('info-rodada').textContent = textoLeitor;

    document.getElementById('lista-dicas').innerHTML = cartaAtual.dicas
        .map((dica, i) => `
            <div class="dica-item" onclick="revelarDica(this, ${i})" role="listitem">
                <strong>${i+1}.</strong>
                <span class="dica-texto">${dica}</span>
            </div>
        `).join('');

    // Mostrar tela de rodada
    document.getElementById('tela-inicial').classList.remove('tela-ativa');
    document.getElementById('tela-rodada').classList.add('tela-ativa');
    
    salvarDados();
}

function revelarDica(elemento, index) {
    if (!elemento.classList.contains('revelada')) {
        elemento.classList.add('revelada');
        dicasReveladas++;
        
        // Animar apenas a dica revelada
        elemento.style.animation = 'none';
        void elemento.offsetWidth; // Trigger reflow
        elemento.style.animation = 'revelarDica 0.3s ease-out';
    }
}

function finalizarRodada() {
    let opcoesHTML = '';
    
    if (modoJogo === 'unico-leitor') {
        // No modo único leitor, todos podem vencer (incluindo o leitor)
        opcoesHTML = jogadores.map(jogador => `
            <button onclick="atribuirPontos('${jogador}')" role="listitem">
                ${jogador}
            </button>
        `).join('');
    } else {
        // Modo tradicional - remove o leitor atual
        opcoesHTML = jogadores.filter((_, index) => index !== jogadorAtualIndex)
            .map(jogador => `
                <button onclick="atribuirPontos('${jogador}')" role="listitem">
                    ${jogador}
                </button>
            `).join('');
    }
    
    // Adicionar opção "Ninguém" se todas as dicas foram reveladas
    if (dicasReveladas >= cartaAtual.dicas.length) {
        opcoesHTML += `
            <button onclick="atribuirPontos('NINGUÉM')" role="listitem" class="btn-ninguem">
                Ninguém acertou
            </button>
        `;
    }
    
    opcoesVencedor.innerHTML = opcoesHTML;
    modalVencedor.style.display = 'flex';
}

function fecharModal() {
    modalVencedor.style.display = 'none';
}

function atribuirPontos(vencedor) {
    if (vencedor === 'NINGUÉM') {
        // Ninguém ganha pontos
        document.getElementById('vencedor-nome').textContent = "Ninguém acertou!";
        document.getElementById('vencedor-pontos').textContent = "A palavra era: " + cartaAtual.palavra;
    } else {
        const pontos = PONTUACAO_BASE - dicasReveladas;
        pontuacao[vencedor] = (pontuacao[vencedor] || 0) + pontos;
        
        document.getElementById('vencedor-nome').textContent = `${vencedor} acertou!`;
        document.getElementById('vencedor-pontos').textContent = `+${pontos} pontos`;
    }
    
    atualizarTabelaPontuacao();
    fecharModal();
    
    document.getElementById('tela-rodada').classList.remove('tela-ativa');
    document.getElementById('tela-vencedor').classList.add('tela-ativa');
    
    salvarDados();
}

function atualizarTabelaPontuacao() {
    const tbody = document.getElementById('pontuacao-body');
    
    // Ordenar jogadores por pontuação (maior primeiro)
    const jogadoresOrdenados = [...jogadores].sort((a, b) => pontuacao[b] - pontuacao[a]);
    
    tbody.innerHTML = jogadoresOrdenados.map(jogador => `
        <tr>
            <td>${jogador}</td>
            <td>${pontuacao[jogador] || 0}</td>
        </tr>
    `).join('');
}

function confirmarProximaRodada() {
    const proximoJogador = jogadores[(jogadorAtualIndex + 1) % jogadores.length];
    const mensagem = modoJogo === 'unico-leitor' 
        ? "Preparar próxima rodada?" 
        : `Próxima rodada será lida por: ${proximoJogador}\nDeseja continuar?`;
    
    if (confirm(mensagem)) {
        proximaRodada();
    }
}

function proximaRodada() {
    if (modoJogo === 'rodadas') {
        jogadorAtualIndex = (jogadorAtualIndex + 1) % jogadores.length;
    }
    // No modo único leitor, jogadorAtualIndex permanece o mesmo
    
    document.getElementById('tela-vencedor').classList.remove('tela-ativa');
    iniciarRodada();
}

function finalizarJogo() {
    if (confirm("Deseja realmente finalizar o jogo? A pontuação atual será mantida.")) {
        // Mostrar tela inicial
        document.getElementById('tela-vencedor').classList.remove('tela-ativa');
        document.getElementById('tela-inicial').classList.add('tela-ativa');
        
        // Atualizar lista de jogadores com pontuação
        atualizarListaJogadores();
    }
}

function novoJogo() {
    if (jogadores.length > 0 && !confirm("Isso reiniciará todo o jogo. Continuar?")) {
        return;
    }
    
    jogadores = [];
    pontuacao = {};
    cartasDisponiveis = [];
    jogadorAtualIndex = 0;
    limparDados();
    
    // Resetar UI
    document.getElementById('lista-jogadores').innerHTML = '';
    document.querySelectorAll('.jogador-input').forEach((input, index) => {
        if (index > 0) input.remove();
    });
    
    // Resetar inputs
    const primeiroInput = document.querySelector('.jogador-input input');
    if (primeiroInput) primeiroInput.value = '';
    
    document.getElementById('tela-vencedor').classList.remove('tela-ativa');
    document.getElementById('tela-rodada').classList.remove('tela-ativa');
    document.getElementById('tela-inicial').classList.add('tela-ativa');
}