# Estúdio 3D — loja + gestão de custos

Site estático (HTML, CSS e JavaScript, sem build) com:

- **Loja pública**: as peças que você marcar como visíveis, com foto, preço, disponibilidade e botão de pedido pelo WhatsApp.
- **Gestão** (`#painel`), que só você acessa:
  - **Peças e custos**: gramas do projeto por filamento, **peso real** (com torre e purgas), tempo de impressão, acabamento e extras. Calcula o custo (filamento, energia, reserva para falhas, desgaste e manutenção da impressora, mão de obra, embalagem) e sugere o preço pela margem.
  - **Licença e origem**: link do MakerWorld, tipo de licença e anotações. Nada disso aparece para o público, e o painel avisa se uma peça visível não tem licença comercial.
  - **Filamentos**: preço por kg, estoque restante e aviso de falta. Ao registrar uma venda, o peso usado sai do estoque.
  - **Finanças**: receitas, despesas e investimentos por mês, para onde foi o dinheiro e **payback** (quanto do investimento já voltou e previsão de meses).
  - **Tendências**: lista de termos com nota de interesse, atalhos para Google Trends, MakerWorld e Mercado Livre, e comparação de até 5 termos.
  - **Configurações**: valores da impressora, energia, margem, taxa de venda, WhatsApp e cópia de segurança em JSON.

## Modo local × Supabase

Sem configuração, o site roda em **modo local**: os dados ficam só no navegador e vêm com dados de exemplo. Isso serve para testar.
Para a loja aparecer para todo mundo e os dados ficarem salvos com segurança, conecte o Supabase.

### Conectar o Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (o plano gratuito basta).
2. No **SQL Editor**, rode o arquivo `supabase/schema.sql`.
3. Em **Authentication → Users**, crie seu usuário (e-mail e senha).
4. Rode no SQL Editor, com seu e-mail:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'seu-email@exemplo.com';
   ```
5. Em **Authentication → Sign In / Providers**, desative "Allow new users to sign up".
6. Em **Project Settings → API**, copie a URL e a chave pública (anon/publishable) para o `config.js`.

Se você testou no modo local, use **Configurações → Baixar cópia (JSON)** antes e depois **Importar JSON** já conectado.

## Publicar no GitHub Pages

1. Envie os arquivos para um repositório.
2. Em **Settings → Pages**, escolha a branch `main` e a pasta `/ (root)`.
3. O site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`. A gestão fica em `…/#painel`.

## Usar com o Claude

Com o Supabase conectado ao Claude, você pode pedir coisas como:

- "Pesquise as tendências de impressão 3D desta semana e atualize as notas da aba Tendências."
- "Quais peças têm a pior margem? Sugira novos preços."
- "Lance uma despesa de R$ 99,90 de filamento PETG hoje."

As tabelas são `products`, `filaments`, `transactions`, `trends` e `settings`.

## Pedidos sob medida
A loja tem a seção **“Não achou o que queria?”**, onde o cliente descreve a peça e envia até 3 fotos de referência.
Os pedidos aparecem na gestão em **Sob medida**: lá você vê as fotos, faz o orçamento, responde pelo WhatsApp e transforma em pedido.
Banco: rode `supabase/pedidos_personalizados.sql` (tabela `custom_requests` e bucket privado `pedidos`). O público só consegue enviar; só o gestor lê as fotos.


## Calculadora de custo

Na gestão, a aba **Calculadora** dá o custo e o preço de uma peça sem cadastrar: escolha o filamento, as gramas e o tempo do Bambu Studio (aceita 4h54m, 4:54 ou 4,9). Usa os valores de energia, desgaste, falhas, mão de obra e margem das Configurações. Dá para copiar o orçamento para o WhatsApp ou salvar como peça.
