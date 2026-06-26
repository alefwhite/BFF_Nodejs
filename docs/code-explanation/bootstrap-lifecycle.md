# 🚀 Ciclo de Inicialização da Aplicação (Bootstrap & Lifecycle)

Este documento detalha o fluxo de inicialização da aplicação, descrevendo linha a linha os arquivos responsáveis por subir o servidor Fastify, carregar plug-ins, injetar cabeçalhos e capturar erros de forma global.

---

## 🏁 Entrada do Servidor
### 📝 [server.ts](file:///c:/meus-projetos/BFF_Nodejs/src/server.ts)

O arquivo `server.ts` é o ponto de entrada físico executado pelo runtime do Node.js.

#### Explicação Linha a Linha:

- **Linha 1-3**: Importa o Pino logger centralizado, a instância configurada do app (`app.ts`) e o arquivo de variáveis de ambiente validadas (`env`).
- **Linha 5-10**: Executa a chamada do método `.listen` do Fastify:
  - Configura a porta TCP recuperada do `env.PORT`.
  - Configura o host como `"0.0.0.0"` (indispensável para expor a porta em containers Docker).
- **Linhas 10-12**: Executa um callback resolvedor `.then()`, registrando nos logs que o servidor está ativamente escutando requisições.
- **Linhas 13-16**: Captura falhas críticas de inicialização (.catch). Se a porta estiver ocupada ou ocorrer um erro de permissão do SO, grava o log do erro em nível `error` e encerra a execução da thread do Node.js com o código de encerramento de falha (`process.exit(1)`).

---

## 🛠️ Configuração da Instância do Fastify
### 📝 [app.ts](file:///c:/meus-projetos/BFF_Nodejs/src/app.ts)

Instancia e configura os mecanismos de serialização e de validação JSON do Fastify.

#### Explicação Linha a Linha:

- **Linhas 1-8**: Carrega a leitura inicial do Dotenv e importa a fábrica do Fastify e os compiladores de validação e serialização do `fastify-type-provider-zod`.
- **Linhas 15-17**: Instancia o `Fastify` configurando a propriedade `logger: false`. Desativamos o log nativo do Fastify para usarmos nossa instância rica e assíncrona do Pino Logger.
- **Linhas 19-20**:
  ```typescript
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  ```
  Injeta os compiladores do Zod no Fastify. Isso permite que qualquer rota que contenha esquemas Zod (em query, params, ou body) use o Zod como o validador interno oficial do Fastify.
- **Linhas 23-26**: Executa as funções sequenciais de registro do bootstrap da aplicação.
- **Linhas 28-37**: Registra uma rota especial para servir a especificação Swagger do JSON (`/swagger.json`).
- **Linhas 39-56**: Define a rota de Health Check (`/`) utilizando esquemas Zod para auto-documentar e validar que o retorno é sempre um JSON contendo a string `{ message: "BFF is running!" }`.

---

## 🔗 Processo de Registro (Pasta `src/bootstrap/`)

Para manter o arquivo `app.ts` desacoplado, o carregamento de middleware, plug-ins e lógica é segmentado na pasta `bootstrap`:

### 📝 [register-plugins.ts](file:///c:/meus-projetos/BFF_Nodejs/src/bootstrap/register-plugins.ts)
- Registra plug-ins assíncronos fundamentais de infraestrutura e segurança de rede:
  - **Swagger** (gerador de documentação interativa).
  - **Cors** (permissão de requisições de outras origens/domínios).
  - **Helmet** (adição de cabeçalhos HTTP focados em segurança web contra ataques comuns).

### 📝 [register-hooks.ts](file:///c:/meus-projetos/BFF_Nodejs/src/bootstrap/register-hooks.ts)
- Registra os ganchos (hooks) do ciclo de vida de requisições do Fastify. Executa `fastify.addHook("onRequest", correlationIdHook)`, garantindo que cada requisição receba e repasse um ID de correlação para fins de rastreabilidade (telemetria).

### 📝 [register-middlewares.ts](file:///c:/meus-projetos/BFF_Nodejs/src/bootstrap/register-middlewares.ts)
- Registra tratamentos transversais como a interceptação de erros globais com `fastify.setErrorHandler(errorHandler)`.

### 📝 [register-modules.ts](file:///c:/meus-projetos/BFF_Nodejs/src/bootstrap/register-modules.ts)
- Centraliza a inicialização do cache: se houver `REDIS_URL` configurada no ambiente, inicializa o `RedisCacheAdapter`; caso contrário, faz o degradamento para `InMemoryCacheAdapter`.
- Inicializa e registra os três módulos principais do BFF (`registerPostsModule`, `registerUsersModule`, `registerCommentsModule`), injetando a mesma instância de cache ativa para todos.

---

## 🪝 Ganchos e Middlewares Globais

### 📝 [correlation-id.hook.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/hooks/correlation-id.hook.ts)

Garante que toda requisição de usuário possua um identificador único universal (UUID) associado.

- **Linhas 9-11**: Verifica se o cliente enviou o cabeçalho `x-correlation-id`. Se não foi enviado, gera um UUID dinamicamente usando `randomUUID()` do módulo nativo de criptografia do Node.js. Atualiza o cabeçalho da requisição.
- **Linha 14**: Injeta o mesmo ID no cabeçalho de resposta (`reply.header`), de modo que o cliente ou um sistema de monitoramento de micro-serviços possa correlacionar logs de ponta a ponta.

---

### 📝 [error-handler.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/middleware/error-handler.ts)

Centraliza a interceptação de falhas não tratadas na aplicação, formatando-as em payloads amigáveis e enviando logs estruturados.

- **Linhas 11-14**: Registra um log de nível `error` contendo a stack trace da exceção, o verbo HTTP e a URL afetada.
- **Linhas 17-23 (Erros de Negócio/Customizados)**: Se o erro for uma instância de `AppError` (ou seja, herda de nossa hierarquia de erros personalizados), extrai o código HTTP, o nome da exceção e o código estruturado, devolvendo-os de forma limpa para o cliente.
- **Linhas 26-33 (Erros de Validação)**: Utiliza o utilitário `hasZodFastifySchemaValidationErrors(error)` da biblioteca `fastify-type-provider-zod`. Se a validação automática de entrada (Zod) falhar:
  - Devolve status `400` (Bad Request).
  - Retorna em `details` os erros estruturados detalhados de cada campo que falhou no schema (ex: parâmetro ID não é numérico).
- **Linhas 35-40 (Erros Genéricos)**: Tratamento fail-safe absoluto. Se ocorrer uma exceção desconhecida (como um erro de estouro de memória ou sintaxe do banco de dados), oculta os detalhes técnicos confidenciais do usuário externo para evitar vazamento de dados de infraestrutura e retorna o status `500` padrão.
