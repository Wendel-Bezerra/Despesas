# Saldo — controle pessoal de finanças

React 18 + Vite + Tailwind. Os dados ficam no **Firebase Firestore** (acesso de qualquer aparelho,
funciona offline e sincroniza depois). Sem configurar o Firebase, o app roda só no navegador.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # regras de dinheiro (Vitest)
npm run typecheck
npm run build
```

## Ligar a nuvem (uma vez, ~10 min, plano gratuito)

1. Em <https://console.firebase.google.com> crie um projeto (Analytics pode ficar desligado).
2. **Build → Firestore Database → Criar banco**, modo produção, região `southamerica-east1` (São Paulo).
3. **Build → Authentication → Começar → Google → Ativar**.
4. **Configurações do projeto → Seus apps → Web (`</>`)**: registre o app e copie `apiKey`,
   `authDomain`, `projectId` e `appId` para um arquivo `.env.local` (modelo em `.env.example`).
5. Entre uma vez no app com o Google e copie o UID da conta em **Authentication → Usuários**.
   Em `firestore.rules`, troque o UID pelo seu. Assim só a sua conta consegue ler ou gravar
   (o UID não identifica você, então pode ficar num repositório público).
6. Publique as regras e o site:
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add          # escolha o projeto
   npm run deploy                        # build + regras + hosting
   ```
   O endereço `https://<projeto>.web.app` passa a abrir o app em qualquer aparelho.
   No celular, use "Adicionar à tela inicial".

Na primeira vez que você entrar, se este navegador tiver dados antigos, aparece o botão
**Enviar para a nuvem**. Os dados são copiados e o `localStorage` não é apagado.

## Onde ficam os dados

```
users/{uid}/transactions/{id}   despesas e investimentos
users/{uid}/months/{AAAA-MM}    salário congelado, rendas extras, fixas já lançadas
users/{uid}/recurring/{id}      despesas fixas (com dia de vencimento opcional)
users/{uid}/goals/{id}          metas e reserva de emergência
users/{uid}/meta/settings       mês aberto, salário padrão, orçamento por categoria
```

**Ajustes → Seus dados → Backup completo** baixa tudo num JSON. **Restaurar** recarrega esse
arquivo, e também aceita a exportação JSON antiga.

## Regras de negócio

- Saldo do mês = renda (salário + extras) − despesas − aportes do mês.
- Rendimento soma no saldo investido, mas nunca entra no salário.
- Rendimento automático: investimento com taxa (% ao mês) rende só na virada. Ao fechar o mês, cada
  um recebe a taxa sobre o valor que tem naquele momento (aplicado + rendimentos anteriores −
  resgates), então os juros se acumulam. No mês da aplicação, rende só os dias desde a data
  informada: valor × ((1 + taxa)^(dias/dias do mês) − 1). Exemplo: 1000 a 1% em 16/12 rende 16 de
  31 dias = R$ 5,15. Dinheiro resgatado no meio do mês rende até o dia do resgate. O crédito entra
  no mês que abre, e fechar o mesmo mês de novo não paga duas vezes.
  Investimentos sem taxa (ações, cripto) seguem com "+ Rendimento" manual.
- Fechar o mês congela o salário dele. Um aumento depois não reescreve o histórico.
- Despesas fixas são lançadas quando o mês abre, uma única vez por mês, mesmo que você apague o
  lançamento. Com dia de vencimento, viram contas a pagar (atrasada / vence hoje / paga).
- Compra parcelada: o total é dividido em parcelas, uma por mês a partir do mês aberto. Os
  centavos que sobram vão na 1ª parcela. Remover uma parcela remove a compra inteira (com desfazer).
- Resgate de investimento: sai do saldo investido e volta para o saldo do mês em que foi feito.
- Cartão de crédito: a compra entra no mês em que a fatura vence. Compras a partir do dia de
  fechamento vão para a fatura seguinte; se o vencimento vem antes do fechamento no calendário, a
  fatura vence no mês seguinte ao fechamento. Faturas pagas liberam o limite.
- Forma de pagamento: cada despesa leva Pix, débito, crédito, dinheiro ou boleto. Crédito num
  cartão cadastrado vai para a fatura dele. O histórico filtra por forma e o relatório mostra quanto
  saiu em cada uma; lançamentos antigos aparecem como "Não informado". Despesas fixas podem ter
  forma própria, e na importação ela é sugerida pelo texto do extrato ("PIX ENVIADO", "SAQUE"…).
- Importar extrato (CSV ou OFX): em extrato de conta, valores negativos são gastos e positivos são
  ignorados; em extrato de cartão (tudo positivo), tudo é gasto. Linhas com mesma data, valor e
  descrição de um lançamento existente vêm desmarcadas.
- Tema claro/escuro: cores em variáveis CSS (`src/index.css`); a escolha fica no aparelho.
- Taxa de poupança = (renda − despesas) ÷ renda. Dinheiro investido conta como poupado.
- Metas: o progresso é o valor dos investimentos ligados à meta. A reserva de emergência segue a
  média de gastos dos últimos 3 meses fechados × o número de meses escolhido.
