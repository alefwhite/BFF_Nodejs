# AGENTS.md

# BFF Architecture Guide

## Objetivo

Este projeto é um Backend For Frontend (BFF) responsável por:

- Orquestrar chamadas entre múltiplos serviços.
- Adaptar contratos para o Frontend.
- Centralizar autenticação.
- Aplicar cache quando necessário.
- Implementar Circuit Breaker.
- Nunca conter regras de negócio pertencentes aos microsserviços.

---

# Stack

Obrigatório utilizar:

- Node.js
- Fastify
- TypeScript
- tsx
- Undici
- Opossum
- Zod
- Pino
- Vitest

Não utilizar axios.

Não utilizar express.

Não utilizar classes desnecessárias quando uma função for suficiente.

---

# Arquitetura

Sempre utilizar Arquitetura Hexagonal.

Fluxo obrigatório:

```
HTTP

↓

Controller

↓

Use Case

↓

Port

↓

Adapter

↓

Circuit Breaker

↓

HTTP Client

↓

API Externa
```

Nenhuma camada pode quebrar este fluxo.

---

# Estrutura

```
src/
│
├── modules/
│   │
│   ├── auth/
│   │   │
│   │   ├── application/
│   │   │   ├── use-cases/
│   │   │   ├── dto/
│   │   │   ├── ports/
│   │   │   │   ├── inbound/
│   │   │   │   └── outbound/
│   │   │   ├── mappers/
│   │   │   └── services/
│   │   │
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   ├── value-objects/
│   │   │   ├── enums/
│   │   │   └── exceptions/
│   │   │
│   │   ├── adapters/
│   │   │   ├── inbound/
│   │   │   │   └── http/
│   │   │   │       ├── controllers/
│   │   │   │       ├── routes/
│   │   │   │       └── schemas/
│   │   │   │
│   │   │   └── outbound/
│   │   │       ├── http/
│   │   │       └── mappers/
│   │   │
│   │   ├── infrastructure/
│   │   │   ├── breaker/
│   │   │   ├── clients/
│   │   │   ├── providers/
│   │   │   └── factories/
│   │   │
│   │   └── auth.module.ts
│   │
│   ├── customers/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── adapters/
│   │   ├── infrastructure/
│   │   └── customers.module.ts
│   │
│   ├── products/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── adapters/
│   │   ├── infrastructure/
│   │   └── products.module.ts
│   │
│   ├── orders/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── adapters/
│   │   ├── infrastructure/
│   │   └── orders.module.ts
│   │
│   └── notifications/
│       ├── application/
│       ├── domain/
│       ├── adapters/
│       ├── infrastructure/
│       └── notifications.module.ts
│
├── shared/
│   │
│   ├── config/
│   │
│   ├── constants/
│   │
│   ├── errors/
│   │
│   ├── http/
│   │   ├── http-client.ts
│   │   ├── request.ts
│   │   ├── response.ts
│   │   └── interceptors/
│   │
│   ├── breaker/
│   │   ├── breaker.factory.ts
│   │   ├── breaker.config.ts
│   │   └── types.ts
│   │
│   ├── logger/
│   │   ├── logger.ts
│   │   └── serializers.ts
│   │
│   ├── validation/
│   │   └── zod/
│   │
│   ├── plugins/
│   │   ├── fastify.ts
│   │   ├── swagger.ts
│   │   ├── cors.ts
│   │   ├── helmet.ts
│   │   └── rate-limit.ts
│   │
│   ├── middleware/
│   │
│   ├── hooks/
│   │
│   ├── utils/
│   │
│   └── types/
│
├── bootstrap/
│   ├── register-modules.ts
│   ├── register-plugins.ts
│   ├── register-hooks.ts
│   └── register-middlewares.ts
│
├── app.ts
├── server.ts
│
├── tests/
│   ├── e2e/
│   ├── fixtures/
│   └── helpers/
│
├── .env
├── .env.example
├── tsconfig.json
├── vitest.config.ts
└── package.json
```

Toda feature deve ser autocontida.

Nunca compartilhar código de domínio entre módulos.

---

# Controllers

Responsabilidades:

- receber request
- validar entrada
- chamar use case
- retornar response

Nunca:

- acessar APIs
- utilizar Undici
- utilizar Circuit Breaker
- escrever regra de negócio

---

# Use Cases

Responsáveis por:

- orquestração
- regras do BFF
- composição de respostas

Nunca:

- chamar Undici
- acessar banco
- acessar Fastify
- conhecer detalhes HTTP

Devem depender apenas de Ports.

---

# Ports

Toda integração externa deve possuir uma interface.

Exemplo:

```ts
export interface CustomerGateway {
    getCustomer(id: string): Promise<Customer>
}
```

Nunca implementar lógica dentro da Port.

---

# Adapters

Implementam Ports.

Exemplo:

```
CustomerGateway

↓

CustomerHttpAdapter
```

Toda chamada HTTP deve acontecer aqui.

---

# HTTP Client

Todas as chamadas HTTP devem utilizar Undici.

Nunca utilizar fetch.

Nunca utilizar axios.

Criar um HttpClient reutilizável.

Exemplo:

```
shared/http/http-client.ts
```

Nenhuma feature pode instanciar Undici diretamente.

---

# Circuit Breaker

Toda chamada externa obrigatoriamente passa pelo Opossum.

Fluxo:

```
UseCase

↓

Port

↓

Adapter

↓

Circuit Breaker

↓

HttpClient

↓

API
```

Nunca chamar HttpClient diretamente.

Cada integração possui seu próprio breaker.

Exemplo:

```
CustomerBreaker

PaymentBreaker

ProductBreaker
```

Configuração padrão:

- timeout

- resetTimeout

- errorThresholdPercentage

- volumeThreshold

Centralizar configurações.

---

# DTO

DTO representa somente comunicação.

Nunca utilizar Entity como Response.

Nunca retornar objetos internos.

Sempre criar:

Request DTO

Response DTO

---

# Mapper

Sempre utilizar Mapper.

Nunca retornar resposta da API diretamente.

Exemplo:

```
External API

↓

CustomerMapper

↓

CustomerDto
```

---

# Domain

Domain deve conter apenas:

- Entities

- Value Objects

- Enums

Jamais conhecer:

Fastify

Undici

Opossum

HTTP

JSON

---

# Dependency Injection

Toda dependência deve ser injetada.

Nunca utilizar new dentro de Use Cases.

---

# Tratamento de Erros

Criar erros específicos.

Nunca lançar Error diretamente.

Exemplo:

```
CustomerNotFoundError

IntegrationTimeoutError

CircuitOpenError
```

---

# Logging

Utilizar apenas Pino.

Nunca utilizar console.log.

Registrar:

Request

Response

Tempo de execução

Integrações

Circuit Breaker

Erros

Correlation Id

---

# Validação

Toda entrada deve utilizar Zod.

Nunca confiar nos dados recebidos.

---

# Testes

Cada Use Case deve possuir:

- Unit Test

Cada Adapter deve possuir:

- Integration Test

Nunca testar Controller junto com regra de negócio.

---

# Convenções

Use Cases

```
get-customer.usecase.ts
```

Ports

```
customer.gateway.ts
```

Adapters

```
customer-http.adapter.ts
```

Controllers

```
customer.controller.ts
```

DTO

```
customer-response.dto.ts
```

Mapper

```
customer.mapper.ts
```

Circuit Breaker

```
customer.breaker.ts
```

HTTP Client

```
http-client.ts
```

---

# Regras obrigatórias para IA

Sempre seguir Arquitetura Hexagonal.

Nunca criar atalhos.

Nunca acessar APIs fora de Adapters.

Nunca acessar Undici diretamente.

Nunca utilizar Opossum fora da camada de infraestrutura.

Nunca colocar regra de negócio em Controllers.

Nunca utilizar any.

Sempre utilizar Tipagem Forte.

Sempre criar DTO.

Sempre criar Mapper.

Sempre criar Interfaces.

Sempre criar testes.

Sempre respeitar SOLID.

Sempre escrever código desacoplado.

Sempre reutilizar componentes compartilhados.

Antes de criar qualquer código, verificar se já existe uma implementação semelhante.

Todo código deve ser orientado à manutenção, testabilidade e escalabilidade.

Sempre rodar o comando de lint `pnpm lint`, de testes `pnpm test` e de compilação `pnpm build` antes de concluir as alterações nos arquivos, verificando se existem erros de formatação, lint, falhas nos testes ou problemas de compilação e ajustando-os.