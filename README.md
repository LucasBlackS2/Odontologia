# Odontologia — consultório odontológico (MVP)

Aplicação web de página única para **um dentista** gerenciar pacientes, odontograma e agenda, com uma **tela separada de agendamento online** para os pacientes.

Tudo está em um único arquivo, `index.html` (HTML, CSS e JavaScript puro, sem dependências nem etapa de build).

## Como rodar

Abra o `index.html` no navegador. Sem servidor, os dados ficam salvos só naquele navegador (localStorage).

- Área do dentista: `index.html`
- Tela do paciente: `index.html#agendar`

No primeiro acesso, o dentista cria um **PIN** de 4 a 6 números e preenche o perfil (nome, CRO e clínica). O botão "Ver 3 pacientes de exemplo" cria dados de teste.

## Funcionalidades

### Área do dentista (protegida por PIN)
- **Cadastro de pacientes**: nome, telefone, nascimento, diagnóstico, gravidade (rotina, atenção ou caso complexo), tipo de aparelho e observações.
- **Odontograma 2D** com os 32 dentes (numeração FDI 11–48). Cada dente pode ser marcado como saudável, cárie, obturado, canal, coroa, implante ou extraído, com **sensibilidade**, **bracket de aparelho** e anotação.
- **Boca 3D com mandíbula**, desenhada em WebGL próprio (sem bibliotecas): girar, zoom (roda ou pinça), abrir e fechar a boca, vistas prontas e toque nos dentes para marcar. Casos complexos abrem direto no 3D.
- **Aparelho ortodôntico**: coloca brackets na arcada superior, na inferior ou dente a dente, com o fio desenhado.
- **Retornos**: agendamento por paciente ou por dente, com comentário; agenda com atrasados, hoje e próximos, e botão "Concluir".
- **Histórico** de cada marcação com data e hora, e botão "Desfazer".
- **Lista de pacientes** em cartões com miniatura da boca, diagnóstico, filtros e busca.
- **Pedidos de agendamento**: confirmar (cria ou atualiza a ficha e coloca a consulta na agenda), sugerir outro horário ou recusar.
- **Aviso por WhatsApp**: botão que abre a conversa com a mensagem pronta de confirmação, novo horário, recusa ou lembrete da consulta.
- Bloqueio manual e automático após 15 minutos sem uso.

### Tela do paciente (`#agendar`)
- Nome, idade, telefone, **sintomas para selecionar** (com "Outros" para escrever), "Quero colocar aparelho", data e horário.
- **Boca para tocar** nos dentes que doem.
- **Pré-análise automática** pelos sintomas e dentes marcados (ex.: indicativo de obturação, canal, extração do siso), com nível rotina, prioritário ou urgente. *Não é diagnóstico.*
- Horários que já passaram e horários **já ocupados** não aparecem (segunda a sábado, 8h às 17h30, com pausa de almoço).
- Vários pedidos pelo mesmo acesso, com acompanhamento do status de cada um.

## Limitações do MVP

- Sem back-end, os dados ficam no navegador. O PIN protege a tela, mas não criptografa os dados guardados.
- O bloqueio de horários ocupados depende da agenda do dentista estar sincronizada.
- O WhatsApp abre a conversa com o texto pronto; o envio é feito pelo próprio dentista.

## Próximos passos

- Back-end em **Spring Boot + MySQL** com login real (JWT) e um cadastro por dentista.
- Agendamento público com reserva de horário feita no servidor (sem conflitos).
- Envio automático de mensagens pela API do WhatsApp Business.

## Autor

José Lucas — [LucasBlackS2](https://github.com/LucasBlackS2)
