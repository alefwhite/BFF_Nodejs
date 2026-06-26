# BFF Architecture & Technical Decisions Guide (Boilerplate Study Reference)

Este documento descreve detalhadamente a arquitetura, as decisões técnicas e os fundamentos de design adotados no desenvolvimento deste **Backend For Frontend (BFF)**. Ele foi projetado para servir como objeto de estudo para desenvolvedores que buscam entender padrões modernos de microsserviços, resiliência de rede, concorrência e desacoplamento.

---

## 1. O Padrão Backend For Frontend (BFF)

### O que é e por que usar?
O **BFF (Backend For Frontend)** é um padrão de design no qual uma camada de backend dedicada é criada especificamente para atender às necessidades de uma interface frontend específica (web, mobile, smart TV, etc.).

Em uma arquitetura de microsserviços pura, o frontend muitas vezes precisaria se comunicar com dezenas de microsserviços independentes para renderizar uma única tela. Isso causaria:
1. **Latência de Rede Elevada**: Múltiplas conexões HTTP concorrentes abertas pelo navegador do cliente sobre redes móveis lentas.
2. **Vazamento de Lógica de Integração**: O frontend precisaria saber o endereço de cada microsserviço e coordenar a junção/orquestração dos dados.
3. **Diferença de Protocolos/Contratos**: Microsserviços podem usar estruturas de dados complexas que não são otimizadas para o consumo visual do frontend.

O BFF atua como um **orquestrador**, agregando dados de múltiplas APIs externas, aplicando cache, tratando falhas de forma resiliente e entregando um payload único, limpo e adaptado (via DTOs e Mappers) para o frontend.

---

## 2. Arquitetura Hexagonal (Ports & Adapters)

Para garantir que o BFF seja de fácil manutenção, testável e imune ao acoplamento com tecnologias de terceiros, implementamos a **Arquitetura Hexagonal**.

```
[ HTTP Request ] ────> [ Controller ] ────> [ Use Case ] ────> [ Port (Gateway) ]
                                                                      │
                                                                      ▼
[ External API ] <─── [ Http Client ] <── [ Circuit Breaker ] <── [ Adapter ]
```

### O Fluxo de Execução Obrigatório
Toda requisição segue rigidamente a seguinte cadeia:
1. **Controller (Inbound Adapter)**: O Fastify direciona a requisição HTTP para o Controller correspondente. O Controller valida a entrada de dados (usando Zod), chama o Caso de Uso apropriado e retorna a resposta formatada.
2. **Use Case (Application Core)**: Contém a lógica de orquestração do BFF. Ele **não sabe** como os dados são obtidos (se vêm de uma API, banco ou arquivo). Ele conhece apenas interfaces abstratas chamadas **Ports**.
3. **Port (Application Outbound)**: Uma interface TypeScript (ex: `UsersGateway`) que define o contrato de assinatura da operação.
4. **Adapter (Outbound Adapter)**: Implementação concreta da interface `Port`. É aqui que a infraestrutura se conecta. O adaptador é responsável por realizar a chamada externa real.
5. **Circuit Breaker (Infrastructure wrapper)**: Uma barreira de proteção de rede que envolve a chamada HTTP para evitar falhas em cascata.
6. **HTTP Client (Infrastructure shared)**: O motor HTTP de baixo nível (`HttpClient` baseado no Undici) que trafega os bytes na rede.

### Por que essa separação é valiosa?
- **Desacoplamento Tecnológico**: Se decidirmos trocar o cliente de requisições de rede (Undici) por outro, ou se o serviço de cache mudar de Redis para Memcached, a lógica de negócio do Caso de Uso **permanece 100% inalterada**.
- **Testabilidade**: Como o Caso de Uso depende apenas de interfaces (`Ports`), podemos mockar essas interfaces em testes de unidade com extrema facilidade, sem necessidade de levantar servidores HTTP reais ou conexões com Redis.

---

## 3. Gerenciamento de Conexões HTTP: Undici `Pool` vs `Client`

Uma das decisões mais cruciais de performance neste projeto foi a escolha de como gerenciar conexões HTTP outbound para consumir os microsserviços. 

### Por que Undici em vez de Axios ou Fetch nativo?
- **Axios**: É uma biblioteca pesada, concebida originalmente para rodar no navegador (via XMLHttpRequest) e adaptada para Node.js. Ela adiciona um overhead desnecessário de CPU, não tira proveito total de streams nativos do Node e tem um tamanho de bundle muito maior.
- **Fetch Nativo**: Embora seja nativo no Node.js moderno, por baixo dos panos o fetch utiliza o próprio motor do Undici, mas sem expor facilmente controles finos de pooling e configuração de sockets de baixo nível de forma declarativa e otimizada por endpoint.
- **Undici**: É o cliente HTTP oficial de alta performance desenvolvido pelo time do Node.js. Ele é escrito quase inteiramente em JavaScript focado em otimizações de V8 e micro-benchmarks, sendo até 2 a 3 vezes mais rápido que o `axios` e o módulo `http` clássico.

### A Decisão de Design: `Pool` versus `Client` no Undici

Quando usamos o Undici, temos duas maneiras principais de despachar requisições para uma URL base:

#### 1. O `Client` (Evitado)
O `undici.Client` representa uma **única conexão física TCP/IP** mantida ativa (*Keep-Alive*) com o servidor de destino.
* **Problema de Concorrência (Request Queueing)**: Se o BFF estiver sob alta concorrência (ex: 50 requisições simultâneas de usuários), o `Client` tentará enviar todas por aquela única conexão física TCP. Como HTTP/1.1 não suporta multiplexação real como o HTTP/2, as requisições subsequentes são colocadas em uma **fila interna em memória** no cliente, aguardando que a requisição anterior termine para liberar o socket TCP.
* **Gargalo de Rede**: Isso gera um gargalo massivo de latência artificial, onde requisições rápidas ficam presas atrás de requisições lentas na fila interna.

#### 2. O `Pool` (Adotado)
O `undici.Pool` gerencia um **conjunto (pool) de múltiplos sockets TCP** mantidos abertos com o mesmo destino.
* **Execução Concorrente Real**: Definimos o parâmetro `connections: 10`. Isso significa que o Undici abrirá e gerenciará até 10 conexões físicas TCP simultâneas para aquela API.
* **Ausência de Enfileiramento**: Até 10 requisições podem ser enviadas em paralelo fisicamente ao mesmo tempo. Se o volume exceder 10, apenas o excedente entra em fila temporária, aumentando imensamente o throughput (vazão de dados) do BFF.
* **Prevenção de Socket Starvation (Esgotamento de Portas)**: Ao reutilizar conexões via Keep-Alive através do Pool, evitamos que o sistema operacional abra e feche sockets TCP em alta velocidade. Fechar conexões a cada requisição coloca os sockets no estado `TIME_WAIT` do kernel, o que sob carga pesada resulta em esgotamento das portas efêmeras da máquina host (Socket Starvation), paralisando o BFF.

```
CLIENT (Monoconexão TCP):
BFF Request 1 ───> [ Socket TCP ] ───> API
BFF Request 2 ───> (Fila em memória: aguardando Socket liberar...)
BFF Request 3 ───> (Fila em memória: aguardando Socket liberar...)

POOL (Multi-conexões TCP):
BFF Request 1 ───> [ Socket TCP 1 ] ───> API
BFF Request 2 ───> [ Socket TCP 2 ] ───> API
BFF Request 3 ───> [ Socket TCP 3 ] ───> API
... (até 10 conexões concorrentes reais)
```

* **Descarte de Recursos**: No encerramento da aplicação (evento `onClose` do Fastify), chamamos explicitamente o método `.close()` de cada pool para liberar os sockets físicos e evitar vazamentos de memória/recursos no processo principal.

---

## 4. Camada de Cache Híbrida: Redis + Fallback In-Memory

O BFF frequentemente precisa consolidar dados compostos (ex: Buscar um Comentário + Buscar os dados de Perfil do Autor daquele comentário). Fazer essas múltiplas chamadas HTTP repetidamente a cada requisição do usuário final satura a rede e aumenta o tempo de resposta.

### Abstração via Port (`CacheGateway`)
Não acoplamos a aplicação diretamente a um cliente Redis. Criamos uma porta `CacheGateway` com assinaturas genéricas para `get`, `set` e `del`. 

### Resiliência do Cache: Fail-Safe Redis Adapter
Um erro comum ao utilizar Redis é deixar a aplicação cair ou travar caso o servidor Redis fique temporariamente fora do ar. 

Para evitar isso, o nosso `RedisCacheAdapter` é projetado com princípios **fail-safe** (tolerante a falhas):
1. **Tratamento de Eventos**: Escutamos o evento `error` do cliente `ioredis` e geramos logs de alerta usando o Pino, impedindo que exceções não tratadas derrubem a execução da thread do Node.js.
2. **Try-Catch Silencioso com Degradamento**: Métodos como `get` e `set` são encapsulados em blocos `try/catch`. Caso ocorra uma falha de conexão ou timeout de rede no Redis, o adaptador loga o erro e retorna `null`. O Caso de Uso trata esse retorno `null` como um "cache miss" padrão, buscando os dados atualizados diretamente na API externa de origem. O usuário final não percebe a indisponibilidade do cache, apenas uma sutil alteração no tempo de resposta.

### Fallback In-Memory para Desenvolvimento e Testes
Caso a variável `REDIS_URL` não seja especificada nas configurações, o sistema inicializa automaticamente o `InMemoryCacheAdapter`. Isso elimina a obrigatoriedade de rodar uma instância do Redis localmente durante testes automatizados e o desenvolvimento local inicial, acelerando o ciclo de feedback da equipe.

---

## 5. Resiliência de Rede: Circuit Breaker com Opossum

Ao consumir microsserviços, falhas temporárias de rede, lentidão severa ou instabilidade do serviço integrado são inevitáveis. Se a API de Posts demorar 10 segundos para responder, e o BFF receber centenas de requisições por segundo, todas as threads de eventos do Node.js ficarão presas aguardando a rede, causando degradação total e queda do BFF por esgotamento de recursos.

Para isolar falhas de rede, utilizamos o **Circuit Breaker (Disjuntor)** através da biblioteca `opossum`.

### Estados do Circuit Breaker:
- **CLOSED (Circuito Fechado)**: Estado normal de operação. As chamadas fluem diretamente do Adaptador para o HttpClient do Undici e chegam até a API.
- **OPEN (Circuito Aberto)**: Quando a taxa de erro das chamadas ultrapassa o limite (ex: 50% das chamadas falhando ou estourando timeout de 2s), o circuito se abre. Todas as requisições subsequentes são rejeitadas imediatamente (*fail-fast*) sem sequer tentar tocar a rede, retornando um erro amigável local. Isso poupa recursos do BFF e dá tempo para o microsserviço de destino se recuperar.
- **HALF-OPEN (Circuito Semi-Aberto)**: Após um período de tempo de repouso (ex: 10 segundos), o circuito deixa passar uma quantidade pequena de requisições de teste. Se essas requisições forem bem-sucedidas, o circuito volta para **CLOSED**. Se falharem, retorna imediatamente para **OPEN**.

### Fluxo no BFF:
O Circuit Breaker atua exatamente na camada de **Infraestrutura**, servindo de invólucro para a chamada do HttpClient. Os parâmetros de limites de erros e timeouts são centralizados no arquivo de configurações de infraestrutura de cada módulo para fácil ajuste conforme o perfil do serviço de destino.

---

## 6. Validação e Carregamento Robusto do Ambiente (Zod + Dotenv)

Aplicações modernas em produção devem seguir o princípio do *Fail-Fast na inicialização*. É inaceitável que o BFF suba e comece a responder requisições para só então descobrir, no meio de uma transação, que a variável de URL de um microsserviço de terceiros estava em branco ou digitada incorretamente.

### Estratégia de Carregamento de Ambiente:
1. **Dotenv Duplo**: Lemos o `.env` global do sistema (se houver no diretório de execução) e executamos uma leitura explícita em `src/.env`. Isso garante flexibilidade total se a aplicação for rodada a partir do diretório raiz via gerenciadores de tarefas (`tsx`), ou se for inicializada de forma nativa por orquestradores.
2. **Validação com Zod**: Definimos o `envSchema` mapeando detalhadamente cada tipo (ex: portas numéricas coercitivas, URLs estritas com `z.url()`).
3. **Crash On Invalid Config**: O resultado da validação é inspecionado. Se falhar, imprimimos um log explícito no console mostrando os campos ausentes ou com tipagem errada e disparamos `process.exit(1)`, impedindo que a aplicação seja iniciada em estado corrompido.

---

## 7. Decisões Rápidas de Stack

- **Fastify**: Escolhido em detrimento do Express por possuir maior throughput (performance de requisições por segundo), gerenciamento eficiente de memória, suporte nativo a schemas JSON e TypeScript out-of-the-box.
- **Pino**: Logger estruturado de extrema performance. Ao contrário do `console.log` (que é síncrono e bloqueia a thread principal do Node.js enquanto grava na saída padrão do sistema), o Pino formata logs em JSON de forma assíncrona, sendo indispensável para telemetria estruturada em produção.
- **Zod**: Utilizado tanto para validações de contratos HTTP nos controladores quanto para variáveis de ambiente, provendo tipagem forte estática inferida automaticamente.
- **Vitest**: Um executor de testes moderno e extremamente rápido (baseado em ESM e Vite) que dispensa etapas de compilação intermediárias pesadas requeridas pelo Jest tradicional, suportando nativamente mocks modernos do TypeScript.
