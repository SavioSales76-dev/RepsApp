# REPS — contexto do projeto

App **pessoal** para registrar treinos de musculação e refeições (calorias e proteína). Uso individual, sem login, tudo salvo no aparelho e funcionando offline.

- **Plataforma:** Android primeiro. iOS pode vir depois com o mesmo código.
- **Idioma da interface:** português do Brasil, com sentence case (nunca Title Case). Sem "por favor", sem "com sucesso", sem exclamação.
- **Estilo:** princípios de design da Apple (hierarquia clara, cantos concêntricos, materiais, movimento com mola), aplicados num app Android. Não usar Material Design nem componentes visuais padrão do Android.

## Stack

| Camada | Escolha |
|---|---|
| Base | Expo + TypeScript + expo-router |
| Banco local | expo-sqlite + Drizzle ORM (migrações versionadas) |
| Estado | Zustand (só estado efêmero de UI) |
| Animação | react-native-reanimated |
| Gestos | react-native-gesture-handler |
| Desfoque | expo-blur (com fallback sólido no Android) |
| Haptics | expo-haptics |
| Ícones | lucide-react-native (+ react-native-svg) |
| Fontes | expo-font (Unbounded e Inter, embutidas no app) |
| Outros | expo-keep-awake, expo-file-system, expo-sharing |

Princípio: simples e prático. Nada de backend, autenticação ou bibliotecas de UI prontas.

## Decisões tomadas

1. **Treino do dia por rodízio:** as fichas seguem a ordem A → B → C → A, independente do dia. O próximo treino é a ficha seguinte à da última sessão concluída. Dias da semana na ficha são opcionais e servem só de sugestão.
2. **Sem squircle no Android:** usar `borderRadius` normal (arco circular), mantendo a regra de cantos concêntricos. `borderCurve: 'continuous'` pode ser passado (só tem efeito no iOS).
3. **Descanso sem notificação no MVP:** a tela fica acesa durante o treino (`expo-keep-awake`). O timer guarda o horário de término (`rest_ends_at`), nunca uma contagem regressiva, para sobreviver a background e reabertura.
4. **Catálogo de exercícios separado da ficha:** `exercises` é o catálogo (nome). `plan_exercises` liga ficha e exercício com posição, séries, reps, carga e descanso. Recordes e "última vez" são por exercício do catálogo, valendo entre fichas.

### Arquitetura
- **SQLite é a fonte da verdade.** Telas leem com `useLiveQuery` do Drizzle. Zustand guarda só estado efêmero (folhas abertas, rascunhos, estado do timer na tela).
- **Exclusão lógica** (`archived_at` / `deleted_at`) em fichas, exercícios e registros. Isso preserva histórico e dá o "Desfazer".
- Datas em epoch ms (inteiro). O "dia" é calculado no fuso local. Peso sempre em kg no banco, convertido só na exibição.

## Fonte de verdade do design: Figma

Arquivo **RepsApp** — fileKey `yQyCn7j0mfFQF3JKOE09YJ`
https://www.figma.com/design/yQyCn7j0mfFQF3JKOE09YJ/RepsApp

| Página | Conteúdo |
|---|---|
| `style` (1:3) | Cores, distribuição 60/30/10 e tipografia |
| `ui` (9:397) | Componentes organizados em seções |
| `app` (11:2) | 12 telas em frames de iPhone + protótipo "REPS · MVP" |

Leia as telas e componentes pelos IDs abaixo antes de implementar. Os frames são de iPhone (402 × 874), só referência visual: no Android, respeite as safe areas reais com `react-native-safe-area-context`.

### Telas (página `app`)

| Frame | ID | Rota (em `src/app/`) |
|---|---|---|
| iPhone · Home | 14:78 | `(tabs)/index` |
| iPhone · Treinos | 21:172 | `(tabs)/treinos` |
| iPhone · Refeições | 21:361 | `(tabs)/refeicoes` |
| iPhone · Evolução | 22:302 | `(tabs)/evolucao` |
| iPhone · Registrar (folha do +) | 17:72 | `registrar` (modal transparente) |
| iPhone · Nova refeição | 28:324 | `refeicao/nova` (modal transparente) |
| iPhone · Ficha | 29:441 | `ficha/[id]` |
| iPhone · Treino · Registrando | 20:156 | `treino/[sessaoId]/index` (tela cheia) |
| iPhone · Treino · Descanso | 30:479 | mesma rota, estado de descanso |
| iPhone · Treino · Sair | 30:614 | alerta sobre o treino (`BackHandler` próprio) |
| iPhone · Treino concluído | 20:341 | `treino/[sessaoId]/concluido` |
| iPhone · Perfil | 22:535 | `perfil` (abre pelo avatar da Home) |

### Componentes (página `ui`)

| Componente | ID | Nome no código | Observação |
|---|---|---|---|
| Tab bar | 19:204 | `TabBar` | Variantes `Ativa=Hoje/Treinos/Refeições/Evolução` |
| Button / Primary | 31:500 | `ButtonPrimary` | Tamanhos 56 / 52 / 48; rótulo; ícone à esquerda ou à direita |
| Metric card | 11:4 | `MetricCard` | Rótulo, valor, "faltam X", barra |
| Workout plan | 21:156 | `WorkoutPlanCard` | Letra, nome e resumo da ficha |
| Quick meal | 21:164 | `QuickMeal` | Refeição frequente com + de 1 toque |
| Meal row | 11:11 | `MealRow` | Nome, detalhe, kcal ou botão "Registrar" se pendente |
| Exercise row | 29:427 | `ExerciseRow` | Ordem, nome, detalhe e alça de reordenar |
| Sheet option | 17:71 | `SheetOption` | Variantes `Tipo=Série/Refeição` |

## Tokens

Ficam em `src/theme/`. Nunca use hex solto nos componentes: sempre o token semântico.

### Cores primitivas
```
white        #FFFFFF
gray-50      #F5F5F7
gray-400     #A1A1A6
gray-500     #6E6E73
black        #0A0A0A
orange       #FF3D00
orange-dark  #D93400
```

### Cores semânticas
```
bg/page                     gray-50   (60% da tela)
bg/card                     white
bg/inverse                  black     (30%: card de destaque, menu)
accent/default              orange    (10%: número-chave, ícone ativo, progresso)
accent/strong               orange-dark  (fundo de botão com texto branco: contraste AA)
text/primary                black
text/secondary              gray-500
text/on-inverse             white
text/on-inverse-secondary   gray-400
text/on-accent              white
border/hairline             rgba(10,10,10,0.08)
border/hairline-inverse     rgba(255,255,255,0.12)
fill/inverse-subtle         rgba(255,255,255,0.08)  bloco interno em card preto
fill/inverse-muted          rgba(255,255,255,0.12)  controles sobre preto
fill/inverse-active         rgba(255,255,255,0.14)  aba ativa do menu
fill/inverse-track          rgba(255,255,255,0.16)  trilho de progresso sobre preto
fill/track                  rgba(10,10,10,0.12)     trilho de progresso no claro
fill/grabber                rgba(110,110,115,0.35)  puxador de folha
```

Regras de cor:
- Distribuição **60 / 30 / 10**: branco/cinza claro, preto, laranja.
- Laranja vivo (`accent/default`) só em: número principal, ícone da aba ativa, progresso e destaques pequenos sobre preto. Sobre branco ele dá 3,55:1: só texto grande ou ícone.
- Botões laranja com texto branco usam `accent/strong` (4,73:1).
- Texto laranja pequeno usa `accent/strong` **somente sobre `bg/card` (branco)**. Sobre `bg/page` ele dá 4,34:1 e reprova no AA: não usar texto laranja pequeno direto na página.
- Transparência sempre pelo token com alfa, nunca com `opacity` aplicada em cima de uma cor sólida.

### Tipografia
| Estilo | Fonte | Tamanho / entrelinha | Tracking |
|---|---|---|---|
| Display | Unbounded Black | 72 / 72 | −4% |
| Heading/H1 | Unbounded Bold | 40 / 44 | −3% |
| Heading/H2 | Unbounded SemiBold | 24 / 29 | −2% |
| Heading/H3 | Inter SemiBold | 17 / 22 | −1.5% |
| Body/Regular | Inter Regular | 17 / 24 | −1% |
| Body/Small | Inter Regular | 13 / 18 | 0 |
| Label | Inter SemiBold | 15 / 20 | −0.5% |

- Unbounded: títulos, logotipo `REPS` e números de destaque.
- Inter: todo o texto de interface.
- Números que mudam (séries, cargas, kcal, timer) com `fontVariant: ['tabular-nums']`.
- Tracking em RN é em pontos: `% × fontSize / 100`.
- **Android:** `fontWeight` não funciona com fonte customizada. Cada peso tem seu `fontFamily` próprio. Usar `includeFontPadding: false`.

### Raios
```
radius/full        999  pílulas e círculos
radius/sheet       47   folhas flutuantes (margem 8 da tela)
radius/hero        46   card principal com botão pílula dentro
radius/alert       44   alertas
radius/set         40   card da série atual
radius/bar         32   menu flutuante e cápsulas de 64
radius/card        28   cards padrão
radius/inner       24   bloco dentro de card
radius/sheet-item  23   item dentro de folha
radius/tile        18   bloco interno no card principal
radius/field       16   campos de formulário
radius/control     12   controles dentro de bloco
```

**Cantos concêntricos (regra obrigatória):** elemento arredondado dentro de outro usa `raio_interno = max(4, raio_externo − padding)`, aplicado só nos cantos próximos aos do pai. Exemplos: card 46 com padding 20 → botão pílula de 52 (raio 26); card da série 40 com padding 16 → bloco 24 com padding 12 → controle 12.

### Espaçamento e toque
- Margem lateral da tela: 16. Espaço entre blocos: 16–20. Padding de card: 16 ou 20.
- Múltiplos de 4.
- Área de toque mínima de **44 × 44** (aumente o padding/hitSlop, não o desenho).

### Ícones
Lucide com traço 1.75 (texto regular/medium) ou 2–2.25 (ativo/destaque). Tamanhos 18–24.

## Padrões de interface

- **Menu flutuante:** cápsula preta (altura 64, raio 32, padding 8) com 4 abas de 56 × 48, mais um botão laranja circular **+** de 64 ao lado. Sobre um degradê do `bg/page`.
  - **Distância da base no Android:** `insets.bottom + 16` (o "34" do Figma é o inset do iPhone). Listas têm padding inferior suficiente para o conteúdo passar por baixo do menu.
  - Fundo `bg/inverse` a ~90% sobre `expo-blur`. Se o blur pesar no aparelho, usar fundo sólido.
  - Aba ativa: fundo `fill/inverse-active` e ícone `accent/default`. Inativas: ícone `text/on-inverse-secondary`.
  - Abas: Hoje (house), Treinos (dumbbell), Refeições (utensils), Evolução (trending-up). O Perfil abre pelo avatar.
- **Folhas (bottom sheets):** flutuantes, margem de 8 nas laterais e `8 + insets.bottom` na base, raio 47, puxador, título e botão de fechar. O fundo escurece a 40%.
- **Botão voltar do Android** fecha folhas e alertas antes de voltar de tela.
- **Saída do treino** sempre pede confirmação (o progresso fica salvo).
- **Android:** `Pressable` sem ripple (`android_ripple` não usado). StatusBar escura sobre fundo claro. O efeito de "esticar" no overscroll é aceito.

## Movimento
- Molas **sem quique** por padrão (damping alto). Quique só em gesto com impulso.
- Pressionar: `scale 0.97` em 100–160 ms.
- Ease-out forte para entradas: `cubic-bezier(0.23, 1, 0.32, 1)`. Nunca ease-in.
- UI abaixo de 300 ms, com a saída mais rápida que a entrada. Folhas e modais até ~400 ms.
- Nada surge de `scale(0)`: entra de 0.95 com opacidade.
- Anime só `transform` e `opacity`. Respeite o "reduzir movimento" (`useReducedMotion`) trocando deslizes por fade.
- Recompensa: o segmento da série preenche com mola e há um haptic leve ao registrar a série. Haptic de sucesso ao concluir o treino. Haptics com moderação.

## Modelo de dados (SQLite)

```
workout_plans     id, letter, name, weekdays (opcional, "1,4" com 0 = domingo), position, archived_at, created_at
exercises         id, name, archived_at, created_at                       -- catálogo
plan_exercises    id, plan_id, exercise_id, position, sets, reps, weight_kg, rest_seconds, archived_at
workout_sessions  id, plan_id, started_at, finished_at (null = em andamento), rest_ends_at (nullable)
set_logs          id, session_id, exercise_id, plan_exercise_id, set_index, weight_kg, reps, logged_at, deleted_at
meals             id, name, eaten_at, kcal, protein_g, frequent_meal_id (nullable), deleted_at
frequent_meals    id, name, kcal, protein_g, use_count, archived_at
settings          id=1, kcal_goal, protein_goal_g, weekly_workout_goal, default_rest_seconds, weight_unit
```

- Só uma sessão em andamento por vez.
- Próximo treino (rodízio): ficha ativa seguinte, por `position`, à da última sessão concluída.

Derivados (calcular, não guardar): progresso do treino (séries feitas / total), "faltam X g / kcal", volume (Σ peso × reps), recordes (maior carga por exercício do catálogo), "última vez" do exercício e "+X kg vs. última".

## Escopo do MVP

Dentro:
- Fichas: criar, editar, reordenar exercícios, definir séries, reps, carga e descanso.
- Treino em andamento: série atual com stepper de carga e reps, registrar série, timer de descanso (com "Pular"), próxima série, sair com confirmação, tela de concluído com resumo e recorde.
- Refeições: registro manual de kcal e proteína, horário, frequentes com 1 toque, "salvar como frequente", lista do dia e seletor da semana.
- Hoje: card do treino (estados: começar, continuar, concluído hoje), metas do dia e refeições.
- Evolução: volume semanal, meta de proteína nos últimos 7 dias e recordes.
- Perfil: metas (kcal, proteína, treinos por semana), descanso padrão, unidade e exportar dados (JSON via `expo-sharing`).
- Editar e apagar registros, com "Desfazer".
- Estados vazios para o primeiro uso.

Fora por enquanto: login, nuvem, base de alimentos, foto de refeição, social, dark mode, notificações.

## Ordem de construção
1. Projeto Expo com expo-router, fontes e safe areas.
2. `src/theme` com tokens (cores, tipografia, raios, espaçamento).
3. Componentes base, espelhando a página `ui`.
4. Banco (Drizzle + migrações) e seed com a ficha de exemplo do Figma.
5. Telas na ordem: Hoje → Treino em andamento (registrando e descanso) → Concluído → Treinos → Ficha → Refeições → Nova refeição → Evolução → Perfil.
6. Polimento: animações, haptics, estados vazios e botão voltar do Android.

## Convenções de código
- Telas em `src/app/` (expo-router), componentes em `src/components`, banco em `src/db`, stores em `src/stores`, tema em `src/theme`, utilitários em `src/lib`.
- Nomes de componentes iguais aos do Figma (tabela acima).
- Fontes carregadas com `useFonts` em `src/app/_layout.tsx` (funciona no Expo Go). Trocar pelo config plugin do expo-font só se houver motivo.
- Instalar pacotes com `npx expo install`. Rodar `npm run typecheck` antes de dar algo como pronto.
- Ícone do app: frame `appIcon` (9:511) da página `cover` do Figma. O vetor fica em `assets/brand/app-icon.svg` e os PNGs em `assets/images/` (ícone adaptativo do Android com fundo `#FF3D00` e as letras reduzidas a 72/108 para caber na área visível).
- Datas e números no formato brasileiro (`2.180 kcal`, `62,5 kg`, `quinta, 17 de dezembro`) via `Intl`.
- Antes de dar uma tela como pronta, compare com o frame do Figma.
