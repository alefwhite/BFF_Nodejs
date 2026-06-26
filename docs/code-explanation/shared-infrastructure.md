# 🧱 Detalhando a Infraestrutura Compartilhada (`src/shared/`)

A camada de infraestrutura compartilhada centraliza todos os componentes reutilizáveis e utilitários técnicos essenciais de rede, cache, validação e tratamento de erros do BFF. Abaixo, explicamos em detalhes cada um dos arquivos cruciais.

---

## 📡 Cliente HTTP
### 📝 [http-client.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/http/http-client.ts)

Este arquivo encapsula a biblioteca de alta performance **Undici** para gerenciar conexões externas, provendo controle de sockets de baixo nível.

#### Explicação Linha a Linha:

- **Linhas 1-6**: Importa o `Pool` do Undici para gerenciamento de sockets concorrentes de rede, bem como classes de erros personalizadas (`IntegrationError`, `IntegrationTimeoutError`) e o Pino logger para registros.
- **Linhas 8-12 (`HttpClientOptions`)**: Interface TypeScript que define as opções opcionais configuráveis para cada requisição, como cabeçalhos personalizados, query strings dinâmicas (mapeadas como valores primitivos ou indefinidos) e timeout específico.
- **Linha 14 (`HttpClient`)**:
  ```typescript
  export type HttpClient = ReturnType<typeof createHttpClient>;
  ```
  Utiliza o recurso de inferência avançada para exportar o tipo do cliente baseado no retorno exato da função construtora `createHttpClient`. Qualquer consumidor que utilize `HttpClient` terá tipagem garantida automaticamente.
- **Linha 16 (`createHttpClient`)**: Função fábrica que recebe a `baseUrl` de destino e instancia um `Pool` do Undici.
- **Linhas 17-20**: Instancia o `undici.Pool` configurando até `10` conexões TCP físicas persistentes abertas em paralelo com o host de destino. Isso elimina o gargalo de fila de conexão TCP individual (*HTTP/1.1 request queueing*) e protege o sistema operacional contra esgotamento de portas (*socket starvation*).
- **Linhas 22-27 (`request<T>`)**: Método assíncrono interno genérico parametrizado com `<T>`, representando o payload de retorno esperado da API. Restringe o método a literais de strings de verbos HTTP comuns (`GET`, `POST`, `PUT`, `DELETE`).
- **Linhas 30-43 (Query Params)**: Converte o dicionário de opções de consulta para a classe nativa do Node.js `URLSearchParams`, gerando a string de consulta final (ex: `?page=1&limit=10`) ignorando campos `undefined`.
- **Linhas 55-58**: Loga a inicialização da chamada com os metadados do verbo HTTP e a URL completa, provendo rastreabilidade total.
- **Linha 61 (`pool.request`)**: Despacha a chamada HTTP de baixo nível através de uma das conexões ativas do pool. Configura cabeçalhos padrões (como `content-type: application/json`) e os limites de tempo de cabeçalho (`headersTimeout`) e corpo (`bodyTimeout`).
- **Linhas 81-87 (Tratamento de 404)**: Se a API retornar status 404, lê o corpo de erro da resposta assincronamente como texto e lança uma exceção `IntegrationError` detalhada.
- **Linhas 89-103 (Tratamento de Erros de Integração)**: Se o status HTTP retornado for maior ou igual a 400, grava um log estruturado de erro e lança a exceção `IntegrationError`.
- **Linhas 105-110 (Parse de Corpo)**: Lê o corpo da resposta em texto simples. Se estiver vazio, retorna um objeto vazio tipado via asserção de tipo `{} as T`. Se possuir corpo, processa o JSON retornando-o tipado como `T`.
- **Linhas 111-139 (Catch de Exceções de Rede/Timeouts)**:
  - Se a exceção capturada já for um `IntegrationError` relança diretamente.
  - Caso contrário, extrai a propriedade `.code` ou a mensagem. Se for um erro de timeout nativo do Undici (`UND_ERR_HEADERS_TIMEOUT` ou `UND_ERR_BODY_TIMEOUT`), lança um `IntegrationTimeoutError` personalizado.
  - Para quaisquer outras falhas físicas de conexão (ex: falhas de DNS ou recusa de porta), lança um `IntegrationError`.
- **Linhas 142-152**: Retorna um objeto congelado de métodos públicos (`get`, `post`, `put`, `delete`) e um método `close` para fechar graciosamente o pool de conexões TCP.

---

## ⚡ Fábrica de Circuit Breakers
### 📝 [breaker.factory.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/breaker/breaker.factory.ts)

Gerencia a proteção contra falhas em cascata integrando a biblioteca **Opossum**. A fábrica é genérica para que cada integração de API externe seus próprios limites.

#### Explicação Detalhada de Assinaturas de Tipo:

```typescript
export interface CircuitBreakerWrapper<TI extends unknown[], TO> {
  fire: (...args: TI) => Promise<TO>;
  breaker: Opossum<TI, TO>;
}
```
- **`TI extends unknown[]`**: Define que os parâmetros de entrada (`TI`) de qualquer ação a ser envolvida no disjuntor devem vir representados por um array/tupla de tamanho dinâmico.
- **`TO`**: O tipo do resultado de sucesso retornado pela ação.
- **`...args: TI`**: Usa a desestruturação de parâmetros tipados (spread parameters) para passar parâmetros dinâmicos de forma totalmente type-safe.

#### Lógica Interna:
- **Linhas 16-19**: Cria o disjuntor instanciando o `Opossum` com as configurações pré-estabelecidas compartilhadas (`breakerConfig`) e quaisquer propriedades específicas sobrescritas.
- **Linhas 21-38 (Eventos de Monitoramento)**: Registra ouvintes para os estados do disjuntor (`open`, `close`, `halfOpen`, `fallback`), enviando alertas de alteração de estado diretamente para o Pino Logger.
- **Linha 40 (`fireWrapper`)**: Invólucro assíncrono que intercepta as chamadas.
  - **Linhas 41-43**: Se o circuito estiver com estado aberto (`breaker.opened`), lança imediatamente o erro `CircuitOpenError` (princípio de *fail-fast*), impedindo tentativas de conexão de rede redundantes.
  - **Linhas 45-55**: Executa a ação monitorada pelo disjuntor. Se capturar o código de erro nativo do Opossum para circuitos abertos (`EOPENBREAKER`), converte para o erro personalizado `CircuitOpenError` do BFF.

---

## 🛡️ Validação Desacoplada
### 📝 [validation.port.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/validation/validation.port.ts)

Uma interface abstrata que define como as validações de dados se comportam em qualquer parte do sistema.

```typescript
export interface SchemaValidator<T = unknown> {
  validate(data: unknown): T;
}
```
Isso significa que as classes de domínio ou utilitários que validam regras não conhecem a biblioteca Zod diretamente; elas conhecem apenas esse contrato.

---

### 📝 [zod-validator.adapter.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/validation/zod-validator.adapter.ts)

A implementação concreta da porta acima, usando Zod para validação segura.

```typescript
export function createZodValidator<T>(
  schema: ZodSchema<T>,
): SchemaValidator<T> {
  return {
    validate(data: unknown): T {
      const result = schema.safeParse(data);
      if (!result.success) {
        throw new ValidationError("Validation failed", result.error.issues);
      }
      return result.data;
    },
  };
}
```
- **`schema.safeParse`**: Executa a validação no Zod de forma silenciosa (sem lançar erros globais).
- **`ValidationError`**: Caso a validação falhe, encapsula a lista de problemas estruturados do Zod (`result.error.issues`) dentro do erro de validação customizado do projeto.

---

## 💾 Camada de Cache Híbrida
### 📝 [cache.port.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/cache/cache.port.ts)
- Interface TypeScript com a assinatura básica de armazenamento: `get`, `set` e `del`. Garante o desacoplamento de drivers de cache.

### 📝 [redis-cache.adapter.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/cache/redis-cache.adapter.ts)
- Implementação que utiliza o driver `ioredis`. 
- **Conectividade Segura**: Inicializa com `lazyConnect: true` e monitora o evento `"error"` de forma assíncrona.
- **Fail-Safe Try-Catch (Linhas 17-24 e 27-37)**: Todos os métodos do driver são encapsulados em try/catch. Se o Redis estiver indisponível ou offline, o adaptador loga o alerta e retorna `null`. O BFF degradará a performance consultando a API externa, mas a aplicação **não cairá** (tolerância a falhas).

### 📝 [in-memory-cache.adapter.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/cache/in-memory-cache.adapter.ts)
- Implementação simples baseada no objeto nativo do Javascript `Map<string, { value: string; expiry?: number }>` para ambientes de desenvolvimento local sem Redis e para isolamento de testes unitários rápidos.

---

## ⚠️ Tratamento de Erros Personalizados
### 📝 [errors.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/errors/errors.ts)

Define a hierarquia de exceções estendendo o objeto global `Error` do JavaScript.

- **`AppError` (Classe Base)**: Constrói o erro recebendo uma mensagem de falha, o status HTTP de saída correspondente e um código de identificação de erro padronizado. Utiliza `Error.captureStackTrace(this, this.constructor)` para ocultar os detalhes de construção da classe da pilha de chamadas e manter o stack trace limpo.
- **`NotFoundError`**: Lança o status `404`.
- **`ValidationError`**: Lança o status `400` contendo uma propriedade de detalhamento (`details`) contendo erros do esquema de dados.
- **`IntegrationError`**: Lança o status `502` para falhas de rede com microsserviços.
- **`IntegrationTimeoutError`**: Lança o status `504` para estourar de limite de espera.
- **`CircuitOpenError`**: Lança o status `503` (Serviço Indisponível) com tempo de retorno fail-fast.

---

## ⚙️ Variáveis de Ambiente Tipadas
### 📝 [env/index.ts](file:///c:/meus-projetos/BFF_Nodejs/src/shared/config/env/index.ts)

Lê e valida as propriedades de ambiente em tempo de inicialização da aplicação (fail-fast startup).

- **Linhas 4-5**: Executa o Dotenv duas vezes (uma para as variáveis na pasta de runtime raiz e outra forçando leitura na pasta interna `src/.env`) garantindo compatibilidade.
- **Linhas 9-19 (`envSchema`)**: Define a modelagem das variáveis de ambiente usando Zod:
  - `PORT`: Converte strings das portas para números via `z.coerce.number()`.
  - `*_API_URL`: Valida o formato estrito de URL através de `z.url()`.
- **Linhas 21-27**: Valida o objeto `process.env`. Se houver qualquer variável ausente ou inválida, gera uma falha visual com `console.error` estruturado e interrompe a inicialização do container imediatamente (`throw new Error`).
