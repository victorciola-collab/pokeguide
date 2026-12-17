# PokéGuide 1.2.1

[English](README.en.md) · [Contribuir](CONTRIBUTING.md) · [Licenças](LICENSING.md)

Um guia independente em português brasileiro para acompanhar Pokémon Emerald e Platinum até o Hall of Fame. Retome sua leitura, consulte tipos e faça anotações mesmo sem conexão. Os nomes dos jogos, locais, itens e golpes permanecem em inglês.

| Início | Tabela de Tipos |
|:---:|:---:|
| ![Acesso ao guia e à biblioteca](docs/inicio.png) | ![Matriz de ataque e defesa](docs/tipos.png) |

## Como usar

1. Abra o aplicativo pelo endereço HTTPS do projeto. Na biblioteca, escolha Emerald ou Platinum. Para continuar uma partida, toque em **Estou aqui**. A confirmação permite concluir os objetivos obrigatórios anteriores. Os opcionais permanecem como estão.
2. Use **Concluir e avançar** ou navegue sem marcar. Os opcionais são independentes. Pesquise no **Índice** mesmo offline. A leitura começa livre, inclusive após migrar de versões que não registravam a escolha explícita. **Ocultar spoilers** protege etapas futuras. A escolha fica salva.
3. Em **Ferramentas → Favoritos e notas**, acesse etapas e locais marcados, notas e itens salvos. Em **Ferramentas**, compare tipos nas gerações I a IX, combine tipos na própria tabela e consulte as orientações para Emerald3DS Beta 0.6.0.

As duas campanhas somam 128 etapas e 26 diagramas. Pós-jogo e missões opcionais de lendários ficam fora do percentual. A calculadora considera tipos, sem simular habilidades ou clima. Os pacotes da Pokédex são opcionais. Na ficha da equipe, ajuste nível, Nature e Ability e confirme a evolução quando ocorrer no jogo. O integrante mantém suas notas e campos antigos. A análise indica vantagens potenciais pelos tipos (STAB), sem presumir golpes aprendidos.

## Dados por jogo

Em **Equipe** ou **Ferramentas → Pokédex**, selecione Emerald, FireRed, Platinum, HeartGold, Black, Black 2, X, Omega Ruby ou Ultra Sun e toque em **Baixar dados deste jogo**. O primeiro pacote usa até 16,15 MB de tabelas comuns antes da compressão, mais uma pequena consulta da edição. O navegador monta apenas o jogo escolhido. Os demais reutilizam as tabelas. Há 386 a 807 fichas por jogo, equipes e reservas, níveis, golpes, evoluções, análise estratégica e encontros. Formas alternativas e condições especiais têm cobertura parcial. A disponibilidade por área não garante acesso naquele momento.

É possível cancelar, retomar, atualizar e remover em **Ajustes → Conteúdo disponível offline**. A retomada aproveita tabelas completas. Atualizar recompõe a revisão validada pelo aplicativo. Novas revisões dependem de nova validação. A remoção do último pacote, incluindo downloads parciais, libera as tabelas comuns. Exige navegador moderno com IndexedDB, módulos em Web Workers e contexto seguro. A estimativa soma os pacotes de conteúdo, contando cada tabela compartilhada uma vez. A interface e o espaço adicional do navegador ficam de fora.

## Instalação e uso offline

Escolha **Instalar aplicativo** no navegador compatível ou **Compartilhar → Adicionar à Tela de Início** no Safari do iPhone ou iPad. A instalação inicial prepara a interface e Emerald. Abra Platinum com conexão ou baixe o guia em **Ajustes → Conteúdo disponível offline**. Confira **Disponível offline** antes de desconectar. Remover um pacote mantém o progresso. Feche todas as abas e reabra o aplicativo para ativar uma atualização pronta.

## Privacidade

Ao solicitar um pacote ou atualização, o navegador pode consultar pokeapi.co (número da edição) e raw.githubusercontent.com (tabelas da PokéAPI). Esses serviços recebem o IP e cabeçalhos normais do navegador. As requisições omitem credenciais e referenciador. Equipes, notas, favoritos e progresso nunca são parâmetros de consulta. Os pacotes ficam no IndexedDB e não fazem parte do backup.

O progresso, as preferências, as notas e os favoritos ficam no navegador deste dispositivo. O aplicativo não envia backups, não usa telemetria, anúncios, rastreadores ou sincronização remota. As referências abrem sites externos apenas por escolha do leitor. O [GitHub Pages registra IP para segurança](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

O armazenamento não é criptografado pelo aplicativo e pode ser compartilhado com outros sites da mesma origem. Evite notas sensíveis. Antes de trocar de endereço, dispositivo ou navegador ou limpar o armazenamento, use **Ajustes → Exportar progresso**. Guarde o JSON em local privado. A importação validada substitui os dados locais após confirmação.

## Desenvolvimento e direitos

Sirva os arquivos em um servidor estático em contexto seguro. Não há compilação obrigatória. Veja [como executar os testes](CONTRIBUTING.md). O código próprio está sob [MIT](LICENSE). Consulte [fontes e limites](LICENSING.md) e [avisos de terceiros](THIRD_PARTY_NOTICES.md).

Projeto independente de fãs, sem associação oficial ou patrocínio de Nintendo, Game Freak, Creatures ou The Pokémon Company. As marcas pertencem aos respectivos titulares.
