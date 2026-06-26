# BFF Node.js Boilerplate - Estudo e Prática de Arquitetura Hexagonal

Este repositório serve como um **boilerplate (modelo de referência)** para o desenvolvimento de **Backend For Frontend (BFF)** utilizando **Fastify**, **TypeScript**, **Zod**, **Redis** e **Arquitetura Hexagonal**. Seu objetivo principal é fornecer uma base sólida, altamente performática e resiliente para orquestração de microsserviços.

> 📖 **Documentação Adicional**: Para uma explicação detalhada de cada decisão técnica (concorrência com Undici `Pool` vs `Client`, resiliência no Redis Cache, Circuit Breakers e separação de camadas), consulte a [Documentação de Arquitetura Completa](file:///c:/meus-projetos/BFF_Nodejs/docs/ARCHITECTURE.md).

---

## 🏗️ Guia Didático: Arquitetura Hexagonal (Ports & Adapters)

A **Arquitetura Hexagonal** separa a lógica de negócio central (o que o sistema faz) das tecnologias externas (como o sistema se comunica). 

### O Conceito em Analogia
Pense em um videogame (Console):
- O **Núcleo (Core)** é o videogame. Ele contém a placa-mãe, as regras do jogo e a lógica interna. Ele não sabe qual controle ou TV você vai plugar.
- As **Ports (Portas)** são as entradas físicas do videogame (o conector HDMI, a entrada do controle, a tomada de energia).
- Os **Adapters (Adaptadores)** são os dispositivos conectados: o cabo HDMI (adaptador de vídeo), o controle com fio (adaptador de entrada), etc.

Se você decidir trocar uma TV HDMI por uma TV antiga com cabo RCA, você **não precisa abrir o videogame e soldar outra placa**. Você apenas troca o cabo (o adaptador) externo. O videogame continua funcionando sem saber da mudança.

---

## 📁 Estrutura de Pastas e Finalidade das Camadas

A arquitetura hexagonal deste projeto está dividida em módulos independentes (`posts`, `users`, `comments`) e um núcleo compartilhado (`shared`). Cada módulo possui o seguinte fluxo e responsabilidades:

### 1. `domain/` (Domínio)
Contém os modelos de dados e entidades de negócio centrais.
- **O que colocar**: Interfaces e regras fundamentais que descrevem a entidade.
- **Regra de Ouro**: **Nunca** importe nada externo nesta camada (nem Fastify, nem Undici, nem Opossum). Ela deve ser TypeScript puro.
- *Exemplo*: `User` em `src/modules/users/domain/entities/user.entity.ts`.

### 2. `application/` (Aplicação)
Contém os Casos de Uso, Mappers, DTOs e Portas.
- `use-cases/`: Contém a lógica de negócio do BFF (orquestração). Por exemplo, buscar um post, buscar os comentários deste post, associar os autores de cada comentário em paralelo e mapear para a resposta.
- `ports/`: Interfaces que definem como a aplicação espera obter ou enviar dados (ex: `UsersGateway`). Os Casos de Uso dependem apenas destas interfaces.
- `dto/`: Definições tipadas das mensagens de entrada e saída.
- `mappers/`: Traduzem o modelo recebido de APIs externas para os DTOs enviados ao Frontend.

### 3. `adapters/` (Adaptadores)
Implementam a ponte técnica entre o mundo externo e a Aplicação.
- `inbound/http/`: Portas de entrada (como o Frontend consome o BFF).
  - `controllers/`: Recebe as requisições HTTP do Fastify, chama o Use Case correspondente e devolve a resposta HTTP adequada.
  - `routes/`: Mapeia e registra os endpoints no Fastify.
  - `schemas/`: Schemas do Zod para validação rigorosa de parâmetros, query strings e payloads.
- `outbound/http/`: Portas de saída (como o BFF consome as APIs externas/microsserviços).
  - Contém adaptadores (ex: `posts-http.adapter.ts`) que implementam as interfaces das portas (gateways) disparando chamadas de rede reais.

### 4. `infrastructure/` (Infraestrutura)
Utilitários de suporte tecnológico físico para os adaptadores.
- `breaker/`: Instanciação e configurações específicas do Circuit Breaker para as conexões de rede do módulo.

---

## 📂 Pasta `src/shared/`: Onde colocar novos utilitários?

O diretório `src/shared` contém recursos transversais reaproveitados por todos os módulos. Ele está estruturado para receber novas funcionalidades nas seguintes pastas:

### `src/shared/utils/`
Contém funções auxiliares puras e focadas.
* **O que colocar**: Formatadores de dados (data/moeda), conversores de texto, helpers de manipulação profunda de arrays/objetos, geradores de hashes.

### `src/shared/middleware/`
Funções que interceptam e processam as requisições globais.
* **O que colocar**: Validadores de tokens (JWT), checadores de cabeçalhos específicos de autenticação e o manipulador global de exceções (`error-handler.ts`).

### `src/shared/hooks/`
Ganchos vinculados aos ciclos de vida do Fastify.
* **O que colocar**: Injeção automática de `CorrelationId` em todas as requisições (`onRequest`), medição de tempo de resposta HTTP global (`onResponse`).

### `src/shared/plugins/`
Instalações e inicializações de recursos de terceiros no Fastify.
* **O que colocar**: Configuração de CORS, plugins de segurança (Helmet), limitação de requisições (Rate Limit) ou documentação integrada (Swagger).

### `src/shared/config/env/`
Centraliza a leitura, carregamento do `.env` e validação estrita de todas as variáveis de ambiente utilizando Zod para garantir que a aplicação não inicialize com configurações inválidas.

---

## 🧠 Decisões de Design e Escolhas Tecnológicas

### ⚡ Por que usar `Pool` em vez de `Client` no Undici?
Ao lidar com chamadas HTTP em Node.js usando o `undici` (cliente oficial moderno de alta performance), a escolha de gerenciamento de conexão é crucial:
- **`Client`**: Abre uma **única conexão física TCP** para a origem. Se o BFF receber múltiplas requisições simultâneas de usuários, as chamadas HTTP subsequentes serão enfileiradas na rede à espera de liberação desta única conexão TCP, gerando um gargalo drástico.
- **`Pool`**: Gerencia um **grupo de múltiplas conexões TCP concorrentes** (configuramos `connections: 10`). Isso permite que até 10 requisições simultâneas sejam processadas fisicamente em paralelo para cada microsserviço de destino.
- **Prevenção de Socket Starvation**: Ao usar um pool gerenciado que mantém as conexões abertas (*Keep-Alive*), evitamos abrir e fechar conexões TCP repetidamente, economizando o custo do handshake TCP/TLS e prevenindo o esgotamento de portas no sistema operacional sob alta carga concorrente.
- **Fechamento no `onClose`**: No final do ciclo de vida de cada módulo, registramos ganchos para encerrar o `Pool` (ex: `postsHttpClient.close()`) no encerramento do Fastify, evitando vazamento de recursos (*connection leaks*).

### 🛡️ Resiliência com Circuit Breaker (Opossum)
Em arquiteturas orientadas a microsserviços, falhas de rede ou lentidão em APIs parceiras são inevitáveis. Para evitar que uma API de destino indisponível derrube o BFF inteiro (falhas em cascata), todas as chamadas outbound passam pelo **Opossum**:
- Se uma API parceira falhar repetidamente além do limite estipulado (ex: 50% de erro), o circuito **abre** e as chamadas subsequentes são rejeitadas imediatamente (*fail-fast*) sem onerar a rede.
- O Use Case BFF trata a falha de forma resiliente (devolvendo uma resposta parcial/default em vez de quebrar a tela do usuário).

### 💾 Camada de Cache Híbrida (Redis com Fallback In-Memory)
A orquestração de DTOs consolidados (posts + autores + comentários) no BFF envolve múltiplas chamadas HTTP de rede. Caching é indispensável para performance:
- Criamos a porta `CacheGateway`.
- Se a variável `REDIS_URL` for informada no `.env`, a aplicação ativa o **`RedisCacheAdapter`** (utilizando a biblioteca `ioredis`).
- **Resiliência no Cache**: O adaptador Redis é fail-safe. Caso o servidor Redis caia, todas as operações lançam um log via Pino e a aplicação degrada graciosamente para buscar as informações diretamente nas APIs externas sem interromper o serviço.
- Se o Redis não estiver disponível, o sistema inicializa automaticamente o **`InMemoryCacheAdapter`**, ideal para testes automatizados e desenvolvimento local ágil.

---

## ⚡ Sugestões de Melhorias Arquiteturais para Produção

1. **Invalidação de Cache Orientada a Eventos**:
   Atualmente o cache expira de forma passiva através de TTL (Time-To-Live). Em cenários reais, sugerimos implementar invalidação ativa: quando o BFF receber uma requisição de escrita/atualização para um recurso (como adicionar um comentário), deve disparar a invalidação explícita do cache (`cacheGateway.del`) das chaves associadas àquele post/comentário.

2. **Propagação de Contexto (Correlation ID / OpenTelemetry)**:
   Injetar um cabeçalho único (ex: `X-Correlation-Id`) no início de cada requisição no BFF e propagá-lo através das chamadas de rede do `HttpClient` do Undici para as APIs externas. Isso permite rastrear e debugar o fluxo completo de uma requisição em ferramentas de Log distribuído (Kibana, Datadog) e APMs.

3. **Mapeamento Centralizado de Erros Downstream**:
   Adaptar a camada do `error-handler.ts` para interpretar respostas de erro estruturadas vindas dos microsserviços e convertê-las em DTOs de erros amigáveis, mantendo a consistência do contrato com a aplicação front-end.

---

## 🚀 Como Executar a Aplicação (How to Run)

Este repositório fornece duas maneiras principais para subir os microsserviços mockados, a instância de cache e o BFF:

### Opção 1: Via Docker Compose (Recomendado e mais simples)

Esta opção inicializa toda a infraestrutura com um único comando: o BFF, o banco de cache Redis e os 3 microsserviços mockados (`posts`, `comments` e `users` rodando mock via `json-server`).

1. Garanta que possui o Docker e Docker Compose instalados.
2. Na raiz do projeto, execute:
   ```bash
   docker compose up --build
   ```
3. O BFF estará rodando na porta `8080`.
4. Os microsserviços mock estarão rodando nas portas:
   - Posts: `3001`
   - Comments: `3002`
   - Users: `3003`

---

### Opção 2: Execução Local (Manual)

Se você preferir executar as dependências e o BFF localmente em sua máquina (sem Docker):

#### Passo 1: Subir os Microsserviços Mockados (Mock APIs)
1. Acesse o diretório `external-apis`:
   ```bash
   cd external-apis
   ```
2. Instale as dependências locais das APIs (necessário apenas para os scripts de delay):
   ```bash
   pnpm install
   ```
3. Inicialize os três servidores de mock em terminais separados ou em background:
   - **Posts (Porta 3001)**:
     ```bash
     npx json-server@0 posts.json -p 3001 -H 0.0.0.0 --middlewares ./random-delay.js
     ```
   - **Comments (Porta 3002)**:
     ```bash
     npx json-server@0 comments.json -p 3002 -H 0.0.0.0 --delay 500
     ```
   - **Users (Porta 3003)**:
     ```bash
     npx json-server@0 users.json -p 3003 -H 0.0.0.0 --middlewares ./random-delay.js
     ```

#### Passo 2: Subir a instância do Redis (Opcional)
Se você tiver o Redis rodando localmente ou em um container Docker simples, certifique-se de que ele esteja ouvindo na porta `6379`. Se o Redis não estiver ativo, a aplicação detectará a ausência e ativará automaticamente o **In-Memory Cache Fallback** de forma transparente.

#### Passo 3: Configurar e Executar o BFF
1. Na raiz do projeto, instale as dependências:
   ```bash
   pnpm install
   ```
2. Garanta que o arquivo `src/.env` existe (copie de `src/.env.example` se necessário):
   ```bash
   copy src/.env.example src/.env
   ```
3. Inicie o servidor BFF em modo de desenvolvimento (com auto-reload):
   ```bash
   pnpm dev
   ```
4. O BFF estará acessível em `http://localhost:8080`.

---

## 🛠️ Comandos de Desenvolvimento Disponíveis

Na raiz do projeto, os seguintes scripts estão configurados no `package.json`:

- **Iniciar em Dev**: `pnpm dev` (inicia via `tsx` com watcher)
- **Compilar**: `pnpm build` (executa o compilador TypeScript `tsc` e gera a build de produção na pasta `./dist`)
- **Executar Testes**: `pnpm test` (roda a suíte completa de testes unitários e de integração com o `vitest`)
- **Verificar Lint/Formatação**: `pnpm lint` (usa o Biome para corrigir e validar a formatação do código em `./src` e `./tests`)