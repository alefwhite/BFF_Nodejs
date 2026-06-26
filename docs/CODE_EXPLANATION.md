# Guia de Explicação do Código & TypeScript Avançado (BFF Node.js)

Este guia prático foi criado para ajudar desenvolvedores que estão migrando de outras linguagens (Java, Python, PHP, C#) a compreender as técnicas avançadas de **TypeScript** e de **Arquitetura Hexagonal (Ports & Adapters)** aplicadas neste Backend For Frontend (BFF).

---

## 🗺️ Como Navegar nesta Documentação

Para tornar o aprendizado mais fluido e estruturado, dividimos a explicação detalhada do código em 4 tópicos principais. Cada link abaixo levará você a uma explicação linha a linha dos respectivos arquivos:

1. **[Infraestrutura Compartilhada](file:///c:/meus-projetos/BFF_Nodejs/docs/code-explanation/shared-infrastructure.md)**
   - Explicações detalhadas sobre o cliente HTTP de alta performance (Undici), o desacoplamento de validações (Zod), a fábrica genérica de disjuntores (Circuit Breakers/Opossum), adaptadores de cache (Redis e In-Memory), logs estruturados e erros customizados.
2. **[Ciclo de Inicialização (Lifecycle/Bootstrap)](file:///c:/meus-projetos/BFF_Nodejs/docs/code-explanation/bootstrap-lifecycle.md)**
   - Detalhamento de como a aplicação inicializa, a configuração de hooks, ganchos de Correlation ID, middleware global de erros e registro dinâmico dos módulos.
3. **[Arquitetura de Módulos (Hexagonal por dentro)](file:///c:/meus-projetos/BFF_Nodejs/docs/code-explanation/module-architecture.md)**
   - Estudo linha a linha do fluxo hexagonal completo utilizando o módulo `Users` como referência padrão (Controller -> UseCase -> Port -> Adapter -> Breaker -> HTTP Client).
   - Explicação das particularidades de agregação e orquestração real de dados do BFF (módulo `Posts` e `Comments`).
4. **[Padrões de Testes e Mocks](file:///c:/meus-projetos/BFF_Nodejs/docs/code-explanation/testing-patterns.md)**
   - Como testar regras de negócio e de infraestrutura de forma isolada e performática com Vitest.

---

## 🛠️ Recursos Avançados de TypeScript Utilizados no Projeto

Se você vem de linguagens com tipagem nominal (como Java ou C#) ou linguagens de tipagem dinâmica (como Python ou PHP), há alguns conceitos essenciais do sistema de tipos estrutural e estático do TypeScript usados neste BFF:

### 1. Inferencia com `ReturnType` e `typeof`
No Node.js moderno, em vez de criarmos classes pesadas com decoradores de injeção de dependência complexos, muitas vezes usamos **funções fábrica (factory functions)** e closures. Para extrair os tipos dessas instâncias sem duplicar código, usamos:
```typescript
export function createHttpClient(baseUrl: string) {
  return {
    async get(path: string) { ... }
  };
}

// Extrai automaticamente o tipo que a função retorna
export type HttpClient = ReturnType<typeof createHttpClient>;
```
Isso é útil porque qualquer alteração nas funções retornadas pelo factory atualiza o tipo `HttpClient` instantaneamente em todo o projeto.

### 2. Generics Avançados e Variáveis de Argumento (`unknown[]`)
Usamos tipos genéricos flexíveis para criar Circuit Breakers que podem envelopar *qualquer* função, mantendo sua assinatura original intacta:
```typescript
export function createCircuitBreaker<TI extends unknown[], TO>(
  action: (...args: TI) => Promise<TO>,
)
```
- `TI extends unknown[]`: Diz que o parâmetro genérico `TI` representa uma lista de argumentos de tamanho e tipos dinâmicos (um array de parâmetros).
- `TO`: Representa o tipo de retorno da promessa executada.
- `...args: TI`: Garante que, ao invocar o disjuntor, o compilador do TypeScript verificará os tipos exatos de parâmetros requeridos pela função original.

### 3. Validação Desacoplada de Bibliotecas Externas (Ports & Adapters)
Bibliotecas de validação como Zod, Yup ou Joi mudam frequentemente ou podem ser substituídas. Para isolar nosso core do Zod, criamos o padrão Port/Adapter na camada de validação:
- `validation.port.ts`: Define a interface genérica `SchemaValidator<T>`.
- `zod-validator.adapter.ts`: Implementa a interface usando Zod.
- Os modelos e objetos do domínio (como `Email`) usam apenas o `SchemaValidator` abstrato, permanecendo desacoplados de bibliotecas externas específicas.

### 4. Discriminated Unions e Tipos Literais
Em vez de usar strings genéricas, restringimos parâmetros de rede a strings literais específicas:
```typescript
method: "GET" | "POST" | "PUT" | "DELETE"
```
O compilador do TypeScript rejeitará qualquer outra string em tempo de desenvolvimento.

### 5. Coerção Automática de Tipos com Zod e Fastify
Configuramos o Fastify com o `fastify-type-provider-zod`. Isso significa que quando definimos um esquema Zod para a rota (ex: `z.coerce.number()` para o ID da rota `/users/:id`), o TypeScript infere estaticamente e converte dinamicamente os parâmetros da URL de `string` para `number` no objeto `request.params` dentro do controlador.
