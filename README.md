# Odontologia — consultório odontológico

Sistema para **um dentista** gerenciar pacientes, odontograma e agenda, com uma **tela separada de agendamento online** para os pacientes.

- **Front-end:** `frontend/` (React 19, TypeScript, Vite)
- **Back-end:** `backend/` (Java 21, Spring Boot 3, Spring Security com JWT, JPA, MySQL)

O build do React fica em `backend/src/main/resources/static`, então o Spring Boot já serve a tela pronta.

## Como rodar

### Com o servidor (recomendado)

Com Docker:

```bash
docker compose up --build
```

Sem Docker, com o MySQL rodando na sua máquina:

```bash
cd backend
mvn spring-boot:run
```

Para testar sem MySQL, use o perfil `dev`, que grava num arquivo H2 em `backend/dados/`:

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

Depois abra:
- **Área do dentista:** http://localhost:8080. No primeiro acesso, crie o login com nome, e-mail e senha.
- **Tela do paciente:** http://localhost:8080/#agendar. Esse é o link para divulgar.

| Variável | Para quê | Padrão |
|---|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Conexão com o MySQL | `localhost:3306/odontologia`, `root`, `root` |
| `JWT_SECRET` | Assinatura do login (32+ caracteres). **Troque em produção.** | segredo de desenvolvimento |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | WhatsApp Cloud API (opcional) | vazio: as mensagens só vão para o log |
| `PORT` | Porta HTTP | `8080` |

Os horários de atendimento, o almoço e o horário do lembrete ficam em `backend/src/main/resources/application.yml` (`app.agenda` e `app.lembrete`).

### Front-end em desenvolvimento

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173, com /api redirecionado para o Spring Boot (porta 8080)
npm run build    # gera o build dentro de backend/src/main/resources/static
```

Se o back-end não estiver rodando, a tela funciona sem servidor: os dados ficam só naquele navegador (localStorage) e a área do dentista é protegida por um PIN. Esse modo serve para demonstração.

## Funcionalidades

### Área do dentista
- Login com e-mail e senha (token JWT de 12 horas), saída manual e automática após 15 minutos sem uso.
- **Pacientes:** diagnóstico, gravidade, tipo de aparelho e observações.
- **Odontograma 2D** com os 32 dentes (FDI 11–48): cárie, obturação, canal, coroa, implante, extração, sensibilidade, bracket e anotação.
- **Boca 3D com mandíbula** em WebGL próprio: girar, zoom, abrir a boca e tocar nos dentes.
- **Retornos e agenda**, histórico com data e hora, botão "Desfazer" e lista de pacientes com filtros.
- **Pedidos de agendamento:** confirmar (cria ou atualiza a ficha e coloca a consulta na agenda), sugerir outro horário ou recusar.
- Botões de **WhatsApp** com a mensagem pronta.

### Tela do paciente (`#agendar`)
- Nome, idade, telefone, sintomas para selecionar ("Outros" para escrever), aparelho, data e horário.
- Boca para tocar nos dentes que doem e **pré-análise** (obturação, canal, siso etc.). *Não é diagnóstico.*
- Vários pedidos pelo mesmo aparelho. O paciente acompanha o status de cada um pelo código guardado no navegador.

### No servidor
- **Reserva de horário garantida pelo banco:** a tabela `reserva` tem restrição única em (dia, horário). Dois pacientes não conseguem pegar o mesmo horário, mesmo que enviem juntos, e o segundo recebe "horário ocupado".
- **Lembrete automático:** todo dia às 18h, o sistema avisa os pacientes com consulta no dia seguinte.
- **Avisos automáticos** quando o pedido é confirmado, remarcado ou recusado.

## WhatsApp automático

Sem configuração, as mensagens aparecem só no log do servidor (`[WhatsApp não configurado] ...`).

Para enviar de verdade pela **WhatsApp Cloud API** (Meta):
1. Crie um app no Meta for Developers e ative o WhatsApp. Anote o *token* e o *Phone number ID*.
2. No WhatsApp Manager, crie e aprove dois modelos em português (`pt_BR`):
   - `lembrete_consulta`: `Olá, {{1}}! Lembrete da sua consulta com {{2}} em {{3}} às {{4}}. Se precisar remarcar, responda esta mensagem.`
   - `aviso_agendamento`: `Olá, {{1}}! Seu pedido de consulta: {{2}}, em {{3}} às {{4}}. {{5}}`
3. Defina `WHATSAPP_TOKEN` e `WHATSAPP_PHONE_ID`.

Para testar o lembrete sem esperar até as 18h, use `POST /api/lembretes/enviar-agora` com o token do dentista.

## API

| Método e rota | Acesso | Descrição |
|---|---|---|
| `GET /api/auth/status` | público | Se o dentista já foi cadastrado |
| `POST /api/auth/primeiro-acesso` | público (uma vez) | Cria o dentista e devolve o token |
| `POST /api/auth/login` | público | E-mail e senha → token (bloqueio de 1 min após 5 erros) |
| `GET /api/public/clinica` | público | Nome, CRO e clínica |
| `GET /api/public/agenda` | público | Horários de atendimento e horários ocupados (sem nomes) |
| `POST /api/public/pedidos` | público | Novo pedido; devolve o `codigo` do paciente |
| `POST /api/public/pedidos/consulta` | público | Status de vários pedidos pelos códigos |
| `PUT`/`DELETE /api/public/pedidos/{codigo}` | público | Paciente edita ou cancela o próprio pedido |
| `GET`/`PUT /api/clinica` | dentista | Dados da clínica |
| `GET /api/pacientes`, `PUT`/`DELETE /api/pacientes/{id}` | dentista | Fichas. Os retornos são sincronizados com a tabela `consulta` |
| `GET /api/pedidos`, `PUT`/`DELETE /api/pedidos/{id}` | dentista | Listar, remarcar, recusar ou excluir |
| `POST /api/pedidos/{id}/confirmar` | dentista | Confirma e salva a ficha numa única transação |
| `POST /api/lembretes/enviar-agora` | dentista | Envia já os lembretes de amanhã |

## Estrutura do front-end

```
frontend/src
├── App.tsx            Rotas (#atendimento, #pacientes, #pedidos, #agendar), login e estado
├── contexto.tsx       Contexto com os dados e as ações das telas
├── data/              Tipos e camada de dados (API do Spring Boot ou navegador)
├── lib/               Dentes, sintomas e pré-análise, horários, WhatsApp e motor 3D (WebGL)
└── components/        Atendimento, Odontograma, Boca3D, Agenda, Pedidos, Agendar, Login e diálogos
```

## Estrutura do back-end

```
backend/src/main/java/com/odontologia
├── config/        SecurityConfig (rotas públicas, JWT HS256, BCrypt)
├── domain/        Dentista, Paciente, Consulta, Pedido, Reserva
├── repository/    Repositórios Spring Data JPA
├── service/       Agenda, Reserva, Paciente, Pedido, Auth, Lembrete
├── notificacao/   WhatsApp Cloud API e avisos
└── web/           Controllers REST e tratamento de erros
```

## Limitações e próximos passos

- Um único dentista por instalação. Para vários dentistas, falta separar os dados por conta.
- Faltam testes automatizados do back-end.
- Fotos e raio-X, orçamento e financeiro, anamnese e termos de LGPD.

## Autor

José Lucas — [LucasBlackS2](https://github.com/LucasBlackS2)
