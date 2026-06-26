# 🧪 Padrões de Testes & Mocks com Vitest

Este documento explica como os testes unitários e de integração são estruturados no projeto, demonstrando a facilidade de teste proporcionada pelo desacoplamento da Arquitetura Hexagonal.

---

## 🔬 Testes Unitários de Casos de Uso
### 📝 [get-user-details.usecase.spec.ts](file:///c:/meus-projetos/BFF_Nodejs/tests/unit/get-user-details.usecase.spec.ts)

Como a lógica de negócio do caso de uso depende puramente de interfaces (**Ports**), podemos mockar todos os acessos a bancos de dados, cache ou APIs sem a necessidade de levantar servidores reais ou bancos Redis.

#### Explicação Detalhada do Teste:

- **Linhas 8-12 (Mock do Cache)**:
  ```typescript
  const mockCacheGateway: CacheGateway = {
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue(undefined),
    del: vi.fn().mockResolvedValue(undefined),
  };
  ```
  Define um objeto mockado contendo as mesmas assinaturas que o `CacheGateway` real requer. Por padrão, define que as consultas ao cache retornam `null` (simulando cache miss).
- **Linhas 14-27 (Teste de Sucesso)**:
  - Cria o mock do gateway de usuários retornando um usuário simulado contendo o e-mail: `getUser: vi.fn().mockResolvedValue({ id: 1, name: "User 1", email: "user1@example.com" })`.
  - Instancia o use case passando os dois mocks por parâmetro (Injeção de dependência via construtor).
  - Executa o método `.execute(1)` e valida via asserção do Vitest (`expect().toEqual`) que os dados foram retornados corretamente e o e-mail foi devidamente formatado e ofuscado (`email: "u***1@example.com"`).
- **Linhas 29-49 (Teste de Cache Hit)**:
  - Cria um mock de cache alternativo retornando dados válidos em `.get`.
  - Instancia o use case. Ao executá-lo, valida que o use case retornou os dados do cache diretamente e que o método `getUser` do gateway de usuários **nunca** foi chamado (`expect(mockUsersGateway.getUser).not.toHaveBeenCalled()`).
- **Linhas 51-64 (Teste de Falha de Integração)**:
  - Configura o gateway de usuários para rejeitar com um erro simulando status `404` (`mockRejectedValue({ statusCode: 404, message: "Not Found" })`).
  - Valida que o caso de uso intercepta a falha e lança a exceção esperada de domínio `NotFoundError`.

---

## 🧪 Testes Unitários de Domain/Value Objects
### 📝 [email.value-object.spec.ts](file:///c:/meus-projetos/BFF_Nodejs/tests/unit/email.value-object.spec.ts)

Valida o isolamento e as regras de negócio puras que residem dentro dos objetos de valor de domínio.

- **Linhas 6-9**: Valida se e-mails com espaços extras e letras maiúsculas são normalizados corretamente pelo Value Object para letras minúsculas e sem espaços (ex: `"  TEST@domain.COM "` vira `"test@domain.com"`).
- **Linhas 11-17**: Testa o comportamento de erro. Valida se o Value Object lança uma exceção personalizada `InvalidEmailException` caso sejam inseridos formatos incorretos (como strings sem `"@"`) ou e-mails curtos.
- **Linhas 19-26**: Garante o comportamento de equivalência estrutural do DDD: dois objetos do tipo `Email` são considerados idênticos se possuírem o mesmo valor de texto interno.

---

## 🌐 Testes de Integração de Adapters
### 📝 [posts-http.adapter.spec.ts](file:///c:/meus-projetos/BFF_Nodejs/tests/integration/posts-http.adapter.spec.ts)

Os testes de integração validam a correta comunicação entre os adaptadores de saída, os Circuit Breakers e o cliente HTTP final, garantindo que as requisições de rede sejam montadas com o formato de rota correto.

- **Linhas 8-18 (Mock do Cliente HTTP de baixo nível)**:
  - Cria um dublê do `HttpClient` mockando o método `.get` para retornar uma resposta contendo as propriedades JSON brutas esperadas da API externa.
- **Linhas 20-21**: Instancia o Circuit Breaker envolvendo o cliente mockado e, em seguida, instancia o `PostsHttpAdapter` concreto.
- **Linhas 23-28**: Dispara a chamada assíncrona do adaptador de integração `adapter.listPosts()` e valida se:
  - O cliente HTTP foi invocado com a URL correta (`/posts`).
  - O disjuntor de circuito repassou o array de dados com sucesso.
