# 📐 Módulo de Referência & Arquitetura Hexagonal

Este documento descreve detalhadamente o funcionamento de um módulo sob a **Arquitetura Hexagonal (Ports & Adapters)**. Utilizaremos o módulo `Users` como referência absoluta ("gold standard") explicando linha a linha o seu fluxo de execução, seguido pelas regras de orquestração do módulo `Posts`.

---

## 🗺️ Fluxo de Execução Hexagonal

Toda requisição externa feita ao BFF flui de fora para dentro da aplicação e depois de dentro para fora, respeitando o desacoplamento de camadas:

```
[Cliente HTTP externo] 
      │
      ▼ (Inbound Adapter)
[Fastify Routes / Schemas]
      │
      ▼
[Controller]
      │
      ▼
[Use Case] (Application Core - Depende apenas de Ports)
      │
      ▼ (Outbound Port)
[UsersGateway (Interface)]
      │
      ▼ (Outbound Adapter - Implementação concreta)
[UsersHttpAdapter]
      │
      ▼ (Circuit Breaker Wrapper)
[UsersBreaker (Opossum)]
      │
      ▼ (Shared Core Infrastructure)
[HttpClient (Undici)]
      │
      ▼
[Microserviço Externo (API)]
```

---

## 👤 Módulo `Users` Linha a Linha

### 1. Injeção de Dependências & Bootstrap
#### 📝 [users.module.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/users.module.ts)

Orquestra e cria manualmente o grafo de dependências do módulo na inicialização do servidor.

- **Linhas 12-15**: Define a função fábrica `registerUsersModule` recebendo a instância do Fastify e a porta comum de cache.
- **Linhas 17-19**: Cria a instância local do `HttpClient` apontando para a URL base da API externa de usuários definida nas variáveis de ambiente.
- **Linha 22**: Cria o disjuntor de circuito de usuários (`usersBreaker`) envolvendo o cliente HTTP.
- **Linha 25**: Cria o adaptador concreto de saída (`usersGateway`) injetando o disjuntor de circuito nele.
- **Linhas 28-32**: Cria as instâncias de Use Cases injetando suas dependências necessárias (`usersGateway` e `cacheGateway`).
- **Linhas 35-38**: Instancia o `controller` injetando os casos de uso criados.
- **Linha 41**: Registra as rotas HTTP no Fastify expondo as funcionalidades do controller para a internet.

---

### 2. Porta de Entrada HTTP (Inbound Adapters)
#### 📝 [users.routes.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/adapters/inbound/http/routes/users.routes.ts)

Define os endpoints de rede associando-os aos respectivos validadores e handlers.

- **Linha 16**: Invoca `.withTypeProvider<ZodTypeProvider>()` na instância do Fastify. É este comando que ativa a inferência de tipo automática de esquemas Zod nos parâmetros da requisição e de resposta do Fastify.
- **Linhas 18-27**: Registra o endpoint `/users`:
  - `schema.response[200]`: Associa o validador `listUsersResponseSchema` para garantir o formato correto de saída.
  - `handler`: Redireciona a execução diretamente para o controlador `controller.handleListUsers`.
- **Linhas 29-39**: Registra `/users/:id`. Associa o esquema de validação do parâmetro `getUserParamsSchema` (Zod coercivo) e do retorno `userResponseSchema`.

---

#### 📝 [users.schemas.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/adapters/inbound/http/schemas/users.schemas.ts)

Define as estruturas de validação com Zod.

- **Linhas 3-7 (`getUserParamsSchema`)**: 
  - `id: z.coerce.number()`: Como parâmetros vindos da URL são sempre strings por padrão na especificação HTTP, usamos o `.coerce` do Zod para forçar a conversão de `"123"` para o número `123`.
- **Linhas 9-13 (`userResponseSchema`)**: Define que o usuário devolvido possui obrigatoriamente um ID numérico, o nome e o e-mail em formato string.
- **Linhas 15-18 (`listUsersResponseSchema`)**: Configura o contrato de retorno paginado:
  ```typescript
  export const listUsersResponseSchema = z.object({
    data: z.array(userResponseSchema),
    total: z.number(),
  });
  ```

---

#### 📝 [users.controller.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/adapters/inbound/http/controllers/users.controller.ts)

Responsável único por receber a requisição, chamar o use case apropriado e despachar a resposta.

- **Linhas 10-13 (`handleListUsers`)**: Dispara a execução do caso de uso de listagem e retorna o payload com status HTTP 200.
- **Linhas 15-22 (`handleGetUser`)**:
  - `FastifyRequest<{ Params: { id: number } }>`: Tipo genérico do Fastify que garante que o compilador sabe que `request.params.id` é do tipo `number`.
  - Extrai o ID convertido, invoca o caso de uso e envia o resultado de volta para o cliente.

---

### 3. Camada do Núcleo de Aplicação (Application Core)
#### 📝 [list-users.usecase.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/application/use-cases/list-users.usecase.ts)

Executa a orquestração do BFF para listagem de usuários aplicando políticas de cache.

- **Linha 12 (`Promise<PaginatedResult<UserResponseDto>>`)**: Utiliza o tipo genérico `PaginatedResult` importado de `@/shared/types` para descrever o retorno envelopado do BFF.
- **Linha 13**: Recupera a chave de cache utilizando a constante centralizada `CACHE_KEYS.USERS_LIST` (evitando strings literais mágicas espalhadas).
- **Linhas 15-19 (Cache Lookup)**: Tenta obter o objeto do cache. Se for encontrado, retorna-o instantaneamente poupando a chamada HTTP de rede.
- **Linhas 22-23 (API Call & Mapping)**: Caso ocorra um *cache miss*, consulta o microsserviço de usuários utilizando a porta de saída abstrata `usersGateway`. Em seguida, converte o modelo de domínio para DTO de saída através de `UserMapper.toListDto()`.
- **Linhas 25-28 (Pagination & Cache Save)**:
  - Estrutura o resultado paginado `{ data: mapped, total: mapped.length }`.
  - Salva o resultado paginado no cache usando o tempo padrão centralizado de TTL (`CACHE_TTL.DEFAULT`).

---

#### 📝 [get-user-details.usecase.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/application/use-cases/get-user-details.usecase.ts)
- Segue a mesma estrutura de cache, mas utiliza a chave parametrizada `CACHE_KEYS.USER_DETAILS(id)`. Se a chamada à API externa retornar o status `404`, intercepta e lança o erro amigável de domínio `NotFoundError` para o middleware global.

---

#### 📝 [users.gateway.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/application/ports/outbound/users.gateway.ts)
- A **Port** (Interface): Apenas define a assinatura dos métodos (`getUser` e `listUsers`) que a infraestrutura externa deve implementar para fornecer os dados.

---

### 4. Camada de Infraestrutura de Saída (Outbound Adapters & Breakers)
#### 📝 [users-http.adapter.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/adapters/outbound/http/users-http.adapter.ts)
- O **Adapter**: Implementa a interface da porta de saída (`UsersGateway`). Note que ele não chama o cliente HTTP diretamente; ele redireciona a chamada para passar obrigatoriamente pela barreira do Circuit Breaker (`usersBreaker.listUsers()`).

---

#### 📝 [users.breaker.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/infrastructure/breaker/users.breaker.ts)

Aplica o padrão Circuit Breaker às chamadas do cliente HTTP do módulo de usuários.

- **Linhas 6-9**: Cria o disjuntor `listUsersBreaker` associando a chamada `httpClient.get<User[]>("/users")` sob o identificador `"UsersService.listUsers"`.
- **Linhas 11-14**: Cria o disjuntor de detalhamento de usuário `getUserBreaker` associando-o ao ID.
- **Linhas 17-18**: Exporta as ações de disparo executadas através do método `.fire(...)` do wrapper do disjuntor.

---

### 5. Camada de Modelagem do Domínio (Domain)
#### 📝 [user.entity.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/domain/entities/user.entity.ts)
- Uma interface TypeScript simples de estrutura de dados que modela os dados brutos de um usuário (ID, Name, Email).

---

#### 📝 [email.value-object.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/domain/value-objects/email.value-object.ts)

Um exemplo clássico de Domain Driven Design (DDD) - objeto de valor autovalidável.

- **Linhas 4-5**: Define um esquema Zod de validação de e-mail e cria uma instância do validador desacoplado `SchemaValidator<string>` através da fábrica `createZodValidator`.
- **Linhas 7-15**: Define a propriedade `value` como privada e somente leitura. O construtor é configurado como `private` de modo que a classe nunca possa ser instanciada diretamente via palavra-chave `new` fora da própria classe.
- **Linhas 17-25 (`Email.create`)**:
  - Normaliza a string limpando espaços em branco e convertendo-a para letras minúsculas.
  - Executa a validação usando o validador desacoplado (`emailValidator.validate`).
  - Se a validação Zod falhar (não for um e-mail correto), lança uma exceção de domínio `InvalidEmailException`.
  - Se for bem-sucedido, instancia e retorna o objeto de e-mail válido.

---

#### 📝 [user.mapper.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/users/application/mappers/user.mapper.ts)

Garante o mapeamento seguro, validação e ofuscação de dados antes de expô-los ao frontend.

- **Linha 7**: Instancia o Value Object de e-mail (`Email.create(user.email)`). Isso força a validação do e-mail do usuário no mapeamento. Se a API externa enviar um e-mail corrompido, a falha é capturada imediatamente.
- **Linha 10**: Devolve o e-mail no DTO aplicando a máscara de segurança (`maskEmail(emailVal.getValue())`), que transforma `"peter@example.com"` em `"p***r@example.com"`.

---

## 🔀 Módulo `Posts` & Orquestração BFF

O módulo de `Posts` demonstra o verdadeiro propósito de um BFF: **Orquestração e Agregação de microsserviços**.

Se o frontend requisitasse posts em um cenário padrão de microsserviços, precisaria fazer dezenas de chamadas HTTP (uma para posts, uma para listar os usuários e mapear o autor de cada post, e outra para listar todos os comentários de cada post). O BFF resolve isso no use case:

### 📝 [list-posts.usecase.ts](file:///c:/meus-projetos/BFF_Nodejs/src/modules/posts/application/use-cases/list-posts.usecase.ts)

- **Linha 28**: Faz a chamada crítica inicial para buscar todos os posts (`postsGateway.listPosts()`). Se o microsserviço de posts falhar, o usecase quebra, pois posts são o núcleo desse endpoint.
- **Linhas 31-46 (Chamadas Paralelas Resilientes)**:
  - Utiliza `Promise.all` para disparar em paralelo a busca de usuários (`usersGateway.listUsers()`) e comentários (`commentsGateway.listComments()`).
  - **Tolerância a Falhas Individuais**: Cada uma dessas duas promessas secundárias é envelopada em um bloco `.catch()`. Se o microsserviço de comentários estiver fora do ar, o catch intercepta o erro, loga um alerta e retorna um array vazio `[]` como fallback.
  - Isso garante que se o serviço de comentários falhar, o usuário ainda verá a lista de posts e seus respectivos autores, sem que a página inteira trave.
- **Linhas 48-67 (Mesclagem e Mapeamento)**:
  - Cria mapas associativos de indexação rápida em memória (`Map`) para associar os usuários pelo ID de autor.
  - Varre a lista de posts estruturando os comentários associados a cada post e seus autores, chamando o `PostMapper.toPostDto()` para devolver uma resposta única, completa e consolidada.
