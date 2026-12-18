# REPS

App pessoal para registrar treinos de musculação e refeições (calorias e proteína). Uso individual, sem login, com tudo salvo no aparelho e funcionando offline.

Feito para Android primeiro, com Expo. O mesmo código pode virar app de iOS depois. A interface segue os princípios de design da Apple (hierarquia clara, cantos concêntricos, movimento com mola), sem componentes do Material Design.

## O que o app faz

**Treinos**
- Fichas (A, B, C…) em rodízio: o próximo treino é a ficha seguinte à da última sessão concluída, independente do dia. Dias da semana na ficha são só sugestão.
- Criar, editar e apagar fichas e exercícios; reordenar exercícios segurando e arrastando.
- Treino em andamento: série atual com stepper de carga e repetições, timer de descanso que sobrevive a fechar o app, "Pular" e confirmação para sair.
- Tela de concluído com resumo, volume e recorde.
- A tela fica acesa durante o treino.

**Refeições**
- Registro manual de calorias, proteína e horário.
- Refeições frequentes com 1 toque e "salvar como frequente".
- Lista do dia e seletor da semana; editar e apagar refeições.

**Hoje, Evolução e Perfil**
- Hoje: card do treino (começar, continuar ou concluído hoje), metas do dia e refeições.
- Evolução: volume semanal, meta de proteína nos últimos 7 dias e recordes.
- Perfil: metas, descanso padrão, unidade de peso (kg ou lb) e exportar dados em JSON.

Apagar fichas, exercícios ou refeições, e registrar uma série, mostra um aviso com "Desfazer". Fichas, exercícios e refeições apagados saem só da tela: o histórico e os recordes continuam.

## Stack

| Camada | Escolha |
|---|---|
| Base | Expo SDK 58 + TypeScript + expo-router |
| Banco local | expo-sqlite + Drizzle ORM (migrações versionadas) |
| Estado | Zustand, só para estado efêmero de interface |
| Animação e gestos | react-native-reanimated e react-native-gesture-handler |
| Outros | expo-haptics, expo-keep-awake, expo-sharing, lucide-react-native |
| Fontes | Unbounded e Inter, embutidas no app |

O SQLite é a fonte da verdade: as telas leem do banco e atualizam sozinhas quando algo muda. Datas ficam em epoch ms e peso sempre em kg, convertido só na exibição.

## Estrutura

```
src/
  app/          telas e rotas (expo-router)
  components/   componentes de interface (nomes iguais aos do Figma)
  db/           esquema, consultas, ações e seed do banco
  lib/          formatação e utilitários
  stores/       estado efêmero (Zustand)
  theme/        tokens de cor, tipografia, raios e movimento
drizzle/        migrações geradas do banco
assets/         ícone, splash e fontes
```

O design de referência está no Figma (arquivo **RepsApp**). As decisões de produto, os tokens e as regras de interface estão em [CLAUDE.md](CLAUDE.md).

## Rodando em desenvolvimento

Requisitos: Node.js 20 ou mais recente.

```bash
npm install
npm start          # abre o Expo; escaneie o QR code com o Expo Go
npm run web        # versão web, útil para testar telas no navegador
```

Antes de dar algo como pronto:

```bash
npm run typecheck
npm run lint
```

### Banco de dados

O esquema fica em `src/db/schema.ts`. Depois de mudar o esquema, gere a migração:

```bash
npm run db:generate
```

As migrações rodam sozinhas quando o app abre. Na primeira abertura, o seed cria as configurações e as fichas de exemplo.

## Gerando o APK

O APK de release já leva o JavaScript embutido e funciona sem o computador. Requisitos: JDK 17 e Android SDK com `ANDROID_HOME` configurado.

```bash
npx expo prebuild -p android
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

O arquivo sai em `android/app/build/outputs/apk/release/app-release.apk`. Para instalar no celular conectado por USB (com a depuração USB ligada):

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

O `-r` atualiza o app sem apagar os dados.

> **Windows:** o build nativo falha se o caminho do projeto tiver acento ou espaços, ou se passar do limite de 260 caracteres do Windows. Nesse caso, copie o projeto para uma pasta curta (por exemplo `C:\r`) e gere o APK de lá. Se ainda der "Filename longer than 260 characters", aponte a pasta temporária do CMake para um caminho curto em `android/app/build.gradle`, dentro de `android { }`:
>
> ```gradle
> externalNativeBuild { cmake { buildStagingDirectory = file("C:/x") } }
> ```
